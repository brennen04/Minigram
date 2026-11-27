import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Post from '#models/post'

test.group('Post persistence', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('stores a post with its author and loads it through the user', async ({ assert }) => {
    const user = await User.create({
      username: 'post_author',
      email: 'post-author@example.com',
      password: 'password123',
    })
    const post = await user
      .related('posts')
      .create({ imageUrl: '/uploads/example.jpg', caption: null })

    await post.load('author')
    assert.equal(post.author.id, user.id)
    assert.equal(post.imageUrl, '/uploads/example.jpg')
    await user.load('posts')
    assert.deepEqual(
      user.posts.map((item) => item.id),
      [post.id]
    )
  })

  test('rejects a post whose user does not exist', async ({ assert }) => {
    await assert.rejects(() => Post.create({ userId: 999999, imageUrl: '/uploads/example.jpg' }))
  })
})
