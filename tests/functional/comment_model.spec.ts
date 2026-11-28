import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Comment from '#models/comment'

test.group('Comment persistence', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('stores a comment with its author and post', async ({ assert }) => {
    const owner = await User.create({
      username: 'owner',
      email: 'owner@example.com',
      password: 'password123',
    })
    const author = await User.create({
      username: 'commenter',
      email: 'commenter@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
    const comment = await Comment.create({
      userId: author.id,
      postId: post.id,
      content: 'Nice photo!',
    })

    await comment.load('author')
    await comment.load('post')
    await post.load('comments')
    assert.equal(comment.author.id, author.id)
    assert.equal(comment.post.id, post.id)
    assert.equal(post.comments[0].content, 'Nice photo!')
  })

  test('rejects comments with missing users or posts', async ({ assert }) => {
    const user = await User.create({
      username: 'writer',
      email: 'writer@example.com',
      password: 'password123',
    })
    const post = await user.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
    await assert.rejects(() =>
      Comment.create({ userId: 999999, postId: post.id, content: 'Hello' })
    )
    await assert.rejects(() =>
      Comment.create({ userId: user.id, postId: 999999, content: 'Hello' })
    )
  })
})
