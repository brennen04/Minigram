import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import Comment from '#models/comment'

test.group('Comment actions', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('validates comments and restricts deletion to their author', async ({ assert }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const owner = await User.create({
      username: 'owner',
      email: 'owner@example.com',
      password: 'password123',
    })
    const user = await User.create({
      username: 'writer',
      email: 'writer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/test.jpg' })
    const other = await Comment.create({ userId: owner.id, postId: post.id, content: 'Original' })
    const page = await fetch(`${base}/login`)
    const cookies = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const token = () =>
      decodeURIComponent(
        cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))!.slice('XSRF-TOKEN='.length)
      )
    const headers = () => ({
      'Cookie': cookies.join('; '),
      'X-XSRF-TOKEN': token(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    })
    const guest = await fetch(`${base}/posts/${post.id}/comments`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ content: 'Hello' }),
      redirect: 'manual',
    })
    assert.equal(guest.status, 401)
    const login = await fetch(`${base}/login`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email: user.email, password: 'password123' }),
      redirect: 'manual',
    })
    for (const cookie of login.headers.getSetCookie().map((item) => item.split(';')[0])) {
      const index = cookies.findIndex((item) => item.split('=')[0] === cookie.split('=')[0])
      if (index >= 0) cookies.splice(index, 1)
      cookies.push(cookie)
    }
    const create = (content: string, id = post.id) =>
      fetch(`${base}/posts/${id}/comments`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ content }),
        redirect: 'manual',
      })
    const blankResponse = await create(' '.repeat(4))
    assert.equal(blankResponse.status, 422)
    const tooLongResponse = await create('x'.repeat(257))
    assert.equal(tooLongResponse.status, 422)
    const validResponse = await create('x'.repeat(256))
    assert.equal(validResponse.status, 302)
    const missingPostResponse = await create('hello', 999999)
    assert.equal(missingPostResponse.status, 404)
    const own = await Comment.query().where('user_id', user.id).firstOrFail()
    assert.lengthOf(own.content, 256)
    const remove = (id: number) =>
      fetch(`${base}/comments/${id}`, { method: 'DELETE', headers: headers(), redirect: 'manual' })
    const otherCommentResponse = await remove(other.id)
    assert.equal(otherCommentResponse.status, 403)
    assert.isNotNull(await Comment.find(other.id))
    const ownCommentResponse = await remove(own.id)
    assert.equal(ownCommentResponse.status, 302)
    assert.isNull(await Comment.find(own.id))
    const missingCommentResponse = await remove(999999)
    assert.equal(missingCommentResponse.status, 404)
  })
})
