import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Post from '#models/post'
import { loginTestUser } from '#tests/support/http_session'

test.group('Post caption editing', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('checks ownership, validates and saves captions, and returns safely', async ({ assert }) => {
    const owner = await User.create({
      username: 'caption_owner',
      email: 'caption-owner@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'caption_other',
      email: 'caption-other@example.com',
      password: 'password123',
    })
    const post = await owner
      .related('posts')
      .create({ imageUrl: '/uploads/test.jpg', caption: 'Original' })
    const ownerSession = await loginTestUser(owner.email, 'password123')
    const otherSession = await loginTestUser(other.email, 'password123')
    const savedCaption = async () => {
      const savedPost = await Post.findOrFail(post.id)
      return savedPost.caption
    }
    const update = (session: typeof ownerSession, id: number, body: object) =>
      fetch(`${session.baseUrl}/posts/${id}`, {
        method: 'PATCH',
        headers: { ...session.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'manual',
      })
    const forbidden = await update(otherSession, post.id, { caption: 'Stolen' })
    assert.equal(forbidden.status, 403)
    assert.equal(await savedCaption(), 'Original')
    const missing = await update(ownerSession, 999999, { caption: 'Missing' })
    assert.equal(missing.status, 404)
    const invalid = await update(ownerSession, post.id, { caption: 'x'.repeat(129) })
    assert.equal(invalid.status, 422)
    assert.equal(await savedCaption(), 'Original')
    const target = `/users/${owner.username}/posts/${post.id}`
    const saved = await update(ownerSession, post.id, { caption: ' Updated ', returnTo: target })
    assert.equal(saved.status, 302)
    assert.equal(saved.headers.get('location'), target)
    assert.equal(await savedCaption(), 'Updated')
    const cleared = await update(ownerSession, post.id, {
      caption: ' ',
      returnTo: 'https://example.com',
    })
    assert.equal(cleared.status, 302)
    assert.equal(cleared.headers.get('location'), '/feed')
    assert.isNull(await savedCaption())
    const max = await update(ownerSession, post.id, { caption: 'x'.repeat(128) })
    assert.equal(max.status, 302)
    assert.lengthOf((await savedCaption())!, 128)
  })
})
