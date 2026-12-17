import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Comment from '#models/comment'
import { loginTestUser } from '#tests/support/http_session'

test.group('Comment editing', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('only the author can save a valid comment and redirects safely', async ({ assert }) => {
    const owner = await User.create({
      username: 'edit_author',
      email: 'edit-author@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'edit_viewer',
      email: 'edit-viewer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/test.jpg' })
    const comment = await Comment.create({ userId: owner.id, postId: post.id, content: 'Original' })
    const authorSession = await loginTestUser(owner.email, 'password123')
    const otherSession = await loginTestUser(other.email, 'password123')
    const update = (session: typeof authorSession, id: number, body: object) =>
      fetch(`${session.baseUrl}/comments/${id}`, {
        method: 'PATCH',
        headers: { ...session.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'manual',
      })
    const currentContent = async () => {
      const saved = await Comment.findOrFail(comment.id)
      return saved.content
    }
    const forbidden = await update(otherSession, comment.id, { content: 'Changed' })
    assert.equal(forbidden.status, 403)
    assert.equal(await currentContent(), 'Original')
    const missing = await update(authorSession, 999999, { content: 'Missing' })
    assert.equal(missing.status, 404)
    for (const content of [' ', 'x'.repeat(257)]) {
      const invalid = await update(authorSession, comment.id, { content })
      assert.equal(invalid.status, 422)
      assert.equal(await currentContent(), 'Original')
    }
    const target = `/users/${owner.username}/posts/${post.id}`
    const updated = await update(authorSession, comment.id, {
      content: ' Updated ',
      returnTo: target,
    })
    assert.equal(updated.status, 302)
    assert.equal(updated.headers.get('location'), target)
    assert.equal(await currentContent(), 'Updated')
    const max = await update(authorSession, comment.id, {
      content: 'x'.repeat(256),
      returnTo: 'https://example.com',
    })
    assert.equal(max.status, 302)
    assert.equal(max.headers.get('location'), '/feed')
    assert.lengthOf(await currentContent(), 256)
  })
})
