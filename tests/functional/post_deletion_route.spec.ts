import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import { randomUUID } from 'node:crypto'
import { access, mkdir, rmdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import uploads from '#config/uploads'
import User from '#models/user'
import { loginTestUser } from '#tests/support/http_session'

test.group('Post deletion action', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('enforces ownership and removes records and the image', async ({ assert }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const owner = await User.create({
      username: 'delete_owner',
      email: 'delete-owner@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'delete_other',
      email: 'delete-other@example.com',
      password: 'password123',
    })
    const filename = `${randomUUID()}.png`
    const path = join(uploads.path, filename)
    await mkdir(uploads.path, { recursive: true })
    await writeFile(path, 'test image')
    const post = await owner.related('posts').create({ imageUrl: `/uploads/${filename}` })
    await db.table('likes').insert({ user_id: other.id, post_id: post.id, created_at: new Date() })
    await db
      .table('comments')
      .insert({ user_id: other.id, post_id: post.id, content: 'Hello', created_at: new Date() })

    async function session(email?: string) {
      const page = await fetch(`${base}/login`)
      const cookies = page.headers.getSetCookie().map((value) => value.split(';')[0])
      const headers = () => ({
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(
          cookies.find((value) => value.startsWith('XSRF-TOKEN='))!.slice('XSRF-TOKEN='.length)
        ),
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      })
      if (email) {
        const response = await fetch(`${base}/login`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ email, password: 'password123' }),
          redirect: 'manual',
        })
        assert.equal(response.status, 302)
        for (const cookie of response.headers.getSetCookie().map((value) => value.split(';')[0])) {
          const index = cookies.findIndex((value) => value.split('=')[0] === cookie.split('=')[0])
          if (index >= 0) cookies.splice(index, 1)
          cookies.push(cookie)
        }
      }
      return (id: number) =>
        fetch(`${base}/posts/${id}`, { method: 'DELETE', headers: headers(), redirect: 'manual' })
    }

    try {
      const guestDelete = await session()
      const guestResponse = await guestDelete(post.id)
      assert.equal(guestResponse.status, 401)
      const otherDelete = await session(other.email)
      const otherResponse = await otherDelete(post.id)
      assert.equal(otherResponse.status, 403)
      assert.exists(await db.from('posts').where('id', post.id).first())
      await access(path)
      const ownerDelete = await session(owner.email)
      const missingResponse = await ownerDelete(999999)
      assert.equal(missingResponse.status, 404)
      const deleted = await ownerDelete(post.id)
      assert.equal(deleted.status, 302)
      assert.equal(deleted.headers.get('location'), '/feed')
      assert.notExists(await db.from('posts').where('id', post.id).first())
      assert.lengthOf(await db.from('likes').where('post_id', post.id), 0)
      assert.lengthOf(await db.from('comments').where('post_id', post.id), 0)
      await assert.rejects(() => access(path))

      const brokenFilename = `${randomUUID()}.png`
      const brokenPath = join(uploads.path, brokenFilename)
      await mkdir(brokenPath)
      try {
        const broken = await owner
          .related('posts')
          .create({ imageUrl: `/uploads/${brokenFilename}` })
        const brokenResponse = await ownerDelete(broken.id)
        assert.equal(brokenResponse.status, 302)
        assert.notExists(await db.from('posts').where('id', broken.id).first())
        await access(brokenPath)
      } finally {
        await rmdir(brokenPath)
      }
    } finally {
      await unlink(path).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
    }
  })

  test('returns to the profile or feed depending on the deleted post', async ({ assert }) => {
    const owner = await User.create({
      username: 'post_return',
      email: 'post-return@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'post_other',
      email: 'post-other@example.com',
      password: 'password123',
    })
    const anchor = await owner.related('posts').create({ imageUrl: `/uploads/${randomUUID()}.png` })
    const next = await owner.related('posts').create({ imageUrl: `/uploads/${randomUUID()}.png` })
    const session = await loginTestUser(owner.email, 'password123')
    const otherSession = await loginTestUser(other.email, 'password123')
    const target = `/users/${owner.username}/posts/${anchor.id}`
    const remove = (id: number, returnTo: string, headers: Record<string, string>) =>
      fetch(`${session.baseUrl}/posts/${id}`, {
        method: 'DELETE',
        redirect: 'manual',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnTo }),
      })
    const denied = await remove(anchor.id, target, otherSession.headers)
    assert.equal(denied.status, 403)
    assert.exists(await db.from('posts').where('id', anchor.id).first())
    const removedNext = await remove(next.id, target, session.headers)
    assert.equal(removedNext.status, 302)
    assert.equal(removedNext.headers.get('location'), target)
    const removedAnchor = await remove(anchor.id, target, session.headers)
    assert.equal(removedAnchor.status, 302)
    assert.equal(removedAnchor.headers.get('location'), `/users/${owner.username}`)
    const unsafePost = await owner
      .related('posts')
      .create({ imageUrl: `/uploads/${randomUUID()}.png` })
    const unsafe = await remove(unsafePost.id, '//example.com', session.headers)
    assert.equal(unsafe.status, 302)
    assert.equal(unsafe.headers.get('location'), '/feed')
  })
})
