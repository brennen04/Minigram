import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import Comment from '#models/comment'
import { loginTestUser } from '#tests/support/http_session'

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

  test('returns safely after comment changes without bypassing validation or ownership', async ({
    assert,
  }) => {
    const owner = await User.create({
      username: 'comment_owner',
      email: 'comment-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'comment_writer',
      email: 'comment-writer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/test.jpg' })
    const ownerComment = await Comment.create({
      userId: owner.id,
      postId: post.id,
      content: 'Owner comment',
    })
    const session = await loginTestUser(viewer.email, 'password123')
    const target = `/users/${owner.username}/posts/${post.id}`
    const headers = { ...session.headers, 'Content-Type': 'application/json' }
    const request = (path: string, method: string, body: object) =>
      fetch(session.baseUrl + path, {
        method,
        headers,
        body: JSON.stringify(body),
        redirect: 'manual',
      })
    const created = await request(`/posts/${post.id}/comments`, 'POST', {
      content: ' Hello ',
      returnTo: target,
    })
    assert.equal(created.status, 302)
    assert.equal(created.headers.get('location'), target)
    const own = await Comment.query().where('user_id', viewer.id).firstOrFail()
    assert.equal(own.content, 'Hello')
    const forbidden = await request(`/comments/${ownerComment.id}`, 'DELETE', { returnTo: target })
    assert.equal(forbidden.status, 403)
    assert.exists(await Comment.find(ownerComment.id))
    const invalid = await request(`/posts/${post.id}/comments`, 'POST', {
      content: ' ',
      returnTo: target,
    })
    assert.equal(invalid.status, 422)
    const removed = await request(`/comments/${own.id}`, 'DELETE', { returnTo: target })
    assert.equal(removed.status, 302)
    assert.equal(removed.headers.get('location'), target)
    assert.isNull(await Comment.find(own.id))
    for (const returnTo of [
      'https://example.com',
      '//example.com',
      '/users/comment_owner/posts/1/../../login',
      null,
    ]) {
      const response = await request(`/posts/${post.id}/comments`, 'POST', {
        content: 'Safe',
        returnTo,
      })
      assert.equal(response.headers.get('location'), '/feed')
      const comment = await Comment.query().where('user_id', viewer.id).firstOrFail()
      const deletion = await request(`/comments/${comment.id}`, 'DELETE', { returnTo })
      assert.equal(deletion.headers.get('location'), '/feed')
    }
  })
})
