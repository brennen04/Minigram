import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import { loginTestUser } from '#tests/support/http_session'

test.group('Profile feed route', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('requires authentication, scopes the selected post, and validates cursors', async ({
    assert,
  }) => {
    const owner = await User.create({
      username: 'route_owner',
      email: 'route-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'route_viewer',
      email: 'route-viewer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/a.jpg' })
    const other = await viewer.related('posts').create({ imageUrl: '/uploads/b.jpg' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const path = `/users/${owner.username}/posts/${post.id}`
    const guest = await fetch(`http://127.0.0.1:${address.port}${path}`, { redirect: 'manual' })
    assert.equal(guest.status, 302)
    const session = await loginTestUser(viewer.email, 'password123')
    const page = await fetch(session.baseUrl + path, { headers: session.headers })
    assert.equal(page.status, 200)
    assert.include(await page.text(), 'profile_feed')
    const mismatch = await fetch(`${session.baseUrl}/users/${owner.username}/posts/${other.id}`, {
      headers: session.headers,
    })
    assert.equal(mismatch.status, 404)
    const missing = await fetch(`${session.baseUrl}/users/${owner.username}/posts/999999`, {
      headers: session.headers,
    })
    assert.equal(missing.status, 404)
    const invalid = await fetch(`${session.baseUrl}${path}?direction=older&cursorId=1`, {
      headers: session.headers,
    })
    assert.equal(invalid.status, 400)
    const invalidComments = await fetch(`${session.baseUrl}${path}?commentsPost=bad`, {
      headers: session.headers,
    })
    assert.equal(invalidComments.status, 400)
    const otherComments = await fetch(`${session.baseUrl}${path}?commentsPost=${other.id}`, {
      headers: session.headers,
    })
    assert.equal(otherComments.status, 404)
  })
})
