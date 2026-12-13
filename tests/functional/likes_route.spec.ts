import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import { loginTestUser } from '#tests/support/http_session'

test.group('Like actions', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('authenticates, safely retries, and only removes the current user’s like', async ({
    assert,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const owner = await User.create({
      username: 'post_owner',
      email: 'owner@example.com',
      password: 'password123',
    })
    const liker = await User.create({
      username: 'post_liker',
      email: 'liker@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/test.jpg' })
    await db.table('likes').insert({ user_id: owner.id, post_id: post.id, created_at: new Date() })

    const page = await fetch(`${base}/login`)
    const initial = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = initial.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Missing CSRF token')
    const token = decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length))
    const guest = await fetch(`${base}/posts/${post.id}/likes`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Cookie': initial.join('; '), 'X-XSRF-TOKEN': token },
    })
    assert.equal(guest.status, 302)
    assert.include(guest.headers.get('location') || '', '/login')

    const login = await fetch(`${base}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': initial.join('; '),
        'X-XSRF-TOKEN': token,
      },
      body: JSON.stringify({ email: 'liker@example.com', password: 'password123' }),
    })
    assert.equal(login.status, 302)
    const updated = login.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const cookies = [
      ...initial.filter(
        (item) => !updated.some((next) => next.split('=')[0] === item.split('=')[0])
      ),
      ...updated,
    ]
    const currentToken = cookies.find((item) => item.startsWith('XSRF-TOKEN='))!
    const headers = {
      'Cookie': cookies.join('; '),
      'X-XSRF-TOKEN': decodeURIComponent(currentToken.slice('XSRF-TOKEN='.length)),
    }
    const action = async (method: string, id = post.id) => {
      const result = await fetch(`${base}/posts/${id}/likes`, {
        method,
        headers,
        redirect: 'manual',
      })
      return result.status
    }

    assert.equal(await action('POST'), 302)
    assert.equal(await action('POST'), 302)
    const likes = await db.from('likes').where('post_id', post.id).orderBy('user_id')
    assert.deepEqual(
      likes.map((like) => like.user_id),
      [owner.id, liker.id]
    )
    assert.equal(await action('DELETE'), 302)
    assert.equal(await action('DELETE'), 302)
    const remaining = await db.from('likes').where('post_id', post.id)
    assert.deepEqual(
      remaining.map((like) => like.user_id),
      [owner.id]
    )
    assert.equal(await action('POST', 999999), 404)
    assert.equal(await action('DELETE', 999999), 404)
  })

  test('returns to an allowed profile feed and falls back for untrusted destinations', async ({
    assert,
  }) => {
    const owner = await User.create({
      username: 'return_owner',
      email: 'return-owner@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/test.jpg' })
    const session = await loginTestUser(owner.email, 'password123')
    const target = `/users/${owner.username}/posts/${post.id}`
    const action = (method: string, returnTo: unknown) =>
      fetch(`${session.baseUrl}/posts/${post.id}/likes`, {
        method,
        redirect: 'manual',
        headers: { ...session.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnTo }),
      })
    for (const method of ['POST', 'DELETE']) {
      const allowed = await action(method, target)
      assert.equal(allowed.status, 302)
      assert.equal(allowed.headers.get('location'), target)
      for (const invalid of [
        'https://example.com',
        '//example.com',
        '/feed?next=https://example.com',
        '/users/return_owner/posts/1/../../login',
        '/users/return_owner/posts/9007199254740992',
        null,
      ]) {
        const result = await action(method, invalid)
        assert.equal(result.status, 302)
        assert.equal(result.headers.get('location'), '/feed')
      }
    }
  })
})
