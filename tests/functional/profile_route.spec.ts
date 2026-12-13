import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import uploads from '#config/uploads'
import { access, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { loginTestUser } from '#tests/support/http_session'

test.group('Read-only profile', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('requires login and displays only the requested user’s public profile and posts', async ({
    assert,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const viewer = await User.create({
      username: 'profile_viewer',
      email: 'viewer@example.com',
      password: 'password123',
    })
    const owner = await User.create({
      username: 'profile_owner',
      fullName: 'Profile Owner',
      email: 'owner@example.com',
      password: 'password123',
    })
    const post = await owner
      .related('posts')
      .create({ imageUrl: '/uploads/owner.jpg', caption: 'Hello' })
    await viewer.related('posts').create({ imageUrl: '/uploads/viewer.jpg' })
    const guest = await fetch(`${base}/users/${owner.username}`, { redirect: 'manual' })
    assert.equal(guest.status, 302)
    assert.include(guest.headers.get('location') || '', '/login')

    const loginPage = await fetch(`${base}/login`)
    const html = await loginPage.text()
    const pageData = html.match(
      /<script data-page="app" type="application\/json">(.*?)<\/script>/s
    )?.[1]
    if (!pageData) throw new Error('Missing Inertia page data')
    const version = (JSON.parse(pageData) as { version: string }).version
    const cookies = loginPage.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Missing CSRF token')
    const login = await fetch(`${base}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice(11)),
      },
      body: JSON.stringify({ email: viewer.email, password: 'password123' }),
    })
    assert.equal(login.status, 302)
    const updated = login.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const cookie = [
      ...cookies.filter(
        (item) => !updated.some((next) => next.split('=')[0] === item.split('=')[0])
      ),
      ...updated,
    ].join('; ')
    const headers = {
      'Cookie': cookie,
      'X-Inertia': 'true',
      'X-Inertia-Version': version,
      'Accept': 'text/html',
    }
    const response = await fetch(`${base}/users/${owner.username}`, { headers })
    assert.equal(response.status, 200)
    const page = (await response.json()) as { component: string; props: { profile: unknown } }
    assert.equal(page.component, 'profile')
    const invalidList = await fetch(`${base}/users/${owner.username}?followList=unknown`, {
      headers,
    })
    assert.equal(invalidList.status, 400)
    const invalidCursor = await fetch(
      `${base}/users/${owner.username}?followList=followers&afterId=0`,
      { headers }
    )
    assert.equal(invalidCursor.status, 400)
    assert.deepEqual(page.props.profile, {
      id: owner.id,
      username: owner.username,
      fullName: 'Profile Owner',
      bio: null,
      avatarUrl: null,
      canEdit: false,
      followersCount: 0,
      followingCount: 0,
      isFollowing: false,
      posts: [{ id: post.id, imageUrl: '/uploads/owner.jpg', caption: 'Hello' }],
    })
    const other = await User.create({
      username: 'profile_other',
      email: 'profile-other@example.com',
      password: 'password123',
    })
    await db.table('follows').insert([
      { follower_id: viewer.id, following_id: owner.id, created_at: new Date() },
      { follower_id: other.id, following_id: owner.id, created_at: new Date() },
      { follower_id: owner.id, following_id: other.id, created_at: new Date() },
    ])
    const followedResponse = await fetch(`${base}/users/${owner.username}`, { headers })
    const followedPage = (await followedResponse.json()) as {
      props: { profile: { followersCount: number; followingCount: number; isFollowing: boolean } }
    }
    assert.equal(followedPage.props.profile.followersCount, 2)
    assert.equal(followedPage.props.profile.followingCount, 1)
    assert.isTrue(followedPage.props.profile.isFollowing)
    const ownResponse = await fetch(`${base}/users/${viewer.username}`, { headers })
    const ownPage = (await ownResponse.json()) as {
      props: { profile: { followersCount: number; followingCount: number; isFollowing: boolean } }
    }
    assert.equal(ownPage.props.profile.followersCount, 0)
    assert.equal(ownPage.props.profile.followingCount, 1)
    assert.isFalse(ownPage.props.profile.isFollowing)
    const missing = await fetch(`${base}/users/missing_user`, { headers })
    assert.equal(missing.status, 404)
    const token = updated.find((item) => item.startsWith('XSRF-TOKEN=')) || xsrf
    const update = (body: object) =>
      fetch(`${base}/settings/profile`, {
        method: 'PATCH',
        redirect: 'manual',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Cookie': cookie,
          'X-XSRF-TOKEN': decodeURIComponent(token.slice(11)),
        },
        body: JSON.stringify(body),
      })
    const tooLong = await update({ fullName: 'Viewer', bio: 'x'.repeat(65) })
    assert.equal(tooLong.status, 422)
    const saved = await update({ fullName: '', bio: 'Hello', userId: owner.id })
    assert.equal(saved.status, 302)
    const refreshed = await User.findOrFail(viewer.id)
    const untouched = await User.findOrFail(owner.id)
    assert.equal(refreshed.bio, 'Hello')
    assert.isNull(refreshed.fullName)
    assert.isNull(untouched.bio)
    const cleared = await update({ fullName: '', bio: '' })
    assert.equal(cleared.status, 302)
    const clearedUser = await User.findOrFail(viewer.id)
    assert.isNull(clearedUser.bio)
    const form = new FormData()
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=',
      'base64'
    )
    form.append('image', new Blob([png], { type: 'image/png' }), 'avatar.png')
    const avatarHeaders = {
      'Cookie': cookie,
      'X-XSRF-TOKEN': decodeURIComponent(token.slice(11)),
      'Accept': 'application/json',
    }
    const upload = await fetch(`${base}/settings/profile/avatar`, {
      method: 'POST',
      redirect: 'manual',
      headers: avatarHeaders,
      body: form,
    })
    assert.equal(upload.status, 302)
    const withAvatar = await User.findOrFail(viewer.id)
    assert.match(withAvatar.avatarUrl!, /^\/uploads\/[0-9a-f-]+\.png$/)
    const file = join(uploads.path, withAvatar.avatarUrl!.slice('/uploads/'.length))
    try {
      await access(file)
      const fake = new FormData()
      fake.append('image', new Blob(['fake'], { type: 'image/png' }), 'fake.png')
      const invalid = await fetch(`${base}/settings/profile/avatar`, {
        method: 'POST',
        redirect: 'manual',
        headers: avatarHeaders,
        body: fake,
      })
      assert.equal(invalid.status, 422)
      const afterInvalid = await User.findOrFail(viewer.id)
      assert.equal(afterInvalid.avatarUrl, withAvatar.avatarUrl)
      await access(file)

      const replacement = new FormData()
      replacement.append('image', new Blob([png], { type: 'image/png' }), 'replacement.png')
      const replaced = await fetch(`${base}/settings/profile/avatar`, {
        method: 'POST',
        redirect: 'manual',
        headers: avatarHeaders,
        body: replacement,
      })
      assert.equal(replaced.status, 302)
      const withReplacement = await User.findOrFail(viewer.id)
      assert.match(withReplacement.avatarUrl!, /^\/uploads\/[0-9a-f-]+\.png$/)
      assert.notEqual(withReplacement.avatarUrl, withAvatar.avatarUrl)
      const replacementFile = join(
        uploads.path,
        withReplacement.avatarUrl!.slice('/uploads/'.length)
      )
      try {
        await access(replacementFile)
        await assert.rejects(() => access(file))
        const remove = await fetch(`${base}/settings/profile/avatar`, {
          method: 'DELETE',
          redirect: 'manual',
          headers: avatarHeaders,
        })
        assert.equal(remove.status, 302)
        const withoutAvatar = await User.findOrFail(viewer.id)
        assert.isNull(withoutAvatar.avatarUrl)
        await assert.rejects(() => access(replacementFile))
      } finally {
        await unlink(replacementFile).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== 'ENOENT') throw error
        })
      }
    } finally {
      await unlink(file).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
    }
  })

  test('accepts the profile text limits and preserves both fields on rejected updates', async ({
    assert,
  }) => {
    const user = await User.create({
      username: 'profile_limits',
      email: 'profile-limits@example.com',
      password: 'password123',
    })
    const session = await loginTestUser(user.email, 'password123')
    const update = (fullName: string, bio: string) =>
      fetch(`${session.baseUrl}/settings/profile`, {
        method: 'PATCH',
        headers: { ...session.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, bio }),
        redirect: 'manual',
      })
    const validName = 'N'.repeat(100)
    const validBio = 'B'.repeat(64)
    const saved = await update(validName, validBio)
    assert.equal(saved.status, 302)
    await user.refresh()
    assert.equal(user.fullName, validName)
    assert.equal(user.bio, validBio)

    for (const [name, bio] of [
      [`${validName}N`, 'New bio'],
      ['New name', `${validBio}B`],
    ]) {
      const rejected = await update(name, bio)
      assert.equal(rejected.status, 422)
      await user.refresh()
      assert.equal(user.fullName, validName)
      assert.equal(user.bio, validBio)
    }
  })
})
