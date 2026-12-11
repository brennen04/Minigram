import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { deletePostRecords } from '#services/delete_post_records'

test.group('Post record deletion', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('removes only the selected post and its likes and comments', async ({ assert }) => {
    const user = await User.create({
      username: 'post_owner',
      email: 'post-owner@example.com',
      password: 'password123',
    })
    const first = await user.related('posts').create({ imageUrl: '/uploads/first.jpg' })
    const second = await user.related('posts').create({ imageUrl: '/uploads/second.jpg' })
    for (const post of [first, second]) {
      await db.table('likes').insert({ user_id: user.id, post_id: post.id, created_at: new Date() })
      await db.table('comments').insert({
        user_id: user.id,
        post_id: post.id,
        content: 'A comment',
        created_at: new Date(),
      })
    }

    await deletePostRecords(first.id)

    assert.isNull((await db.from('posts').where('id', first.id).first()) ?? null)
    assert.lengthOf(await db.from('likes').where('post_id', first.id), 0)
    assert.lengthOf(await db.from('comments').where('post_id', first.id), 0)
    assert.exists(await db.from('posts').where('id', second.id).first())
    assert.lengthOf(await db.from('likes').where('post_id', second.id), 1)
    assert.lengthOf(await db.from('comments').where('post_id', second.id), 1)
  })

  test('rolls back related deletions when the post cannot be deleted', async ({ assert }) => {
    const user = await User.create({
      username: 'rollback_owner',
      email: 'rollback-owner@example.com',
      password: 'password123',
    })
    const post = await user.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
    await db.table('likes').insert({ user_id: user.id, post_id: post.id, created_at: new Date() })
    await db.table('comments').insert({
      user_id: user.id,
      post_id: post.id,
      content: 'A comment',
      created_at: new Date(),
    })
    await db.rawQuery(`CREATE TRIGGER block_post_delete BEFORE DELETE ON posts
      BEGIN SELECT RAISE(ABORT, 'blocked deletion'); END`)

    try {
      await assert.rejects(() => deletePostRecords(post.id))
      assert.exists(await db.from('posts').where('id', post.id).first())
      assert.lengthOf(await db.from('likes').where('post_id', post.id), 1)
      assert.lengthOf(await db.from('comments').where('post_id', post.id), 1)
    } finally {
      await db.rawQuery('DROP TRIGGER block_post_delete')
    }
  })
})
