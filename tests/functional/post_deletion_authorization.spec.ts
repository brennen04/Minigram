import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { authorizePostDeletion } from '#services/authorize_post_deletion'

test.group('Post deletion authorization', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('allows the owner, rejects another user, and identifies a missing post', async ({
    assert,
  }) => {
    const owner = await User.create({
      username: 'owner_check',
      email: 'owner-check@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'other_check',
      email: 'other-check@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/photo.jpg' })

    const result = await authorizePostDeletion(post.id, owner.id)
    assert.equal(result.status, 'allowed')
    if (result.status === 'allowed') assert.equal(result.post.id, post.id)
    const otherResult = await authorizePostDeletion(post.id, other.id)
    const missingResult = await authorizePostDeletion(999999, owner.id)
    assert.equal(otherResult.status, 'forbidden')
    assert.equal(missingResult.status, 'not_found')
    assert.exists(await db.from('posts').where('id', post.id).first())
  })
})
