import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

test.group('Like persistence', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('allows one like per user and post, and rejects missing references', async ({ assert }) => {
    const user = await User.create({
      username: 'liker',
      email: 'liker@example.com',
      password: 'password123',
    })
    const post = await user.related('posts').create({ imageUrl: '/uploads/example.jpg' })
    const like = { user_id: user.id, post_id: post.id, created_at: new Date() }

    await db.table('likes').insert(like)
    const savedLikes = await db.from('likes').where('post_id', post.id)
    assert.equal(savedLikes.length, 1)
    await assert.rejects(() => db.table('likes').insert(like))
    await assert.rejects(() => db.table('likes').insert({ ...like, user_id: 999999 }))
    await assert.rejects(() => db.table('likes').insert({ ...like, post_id: 999999 }))
  })
})
