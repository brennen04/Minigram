import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import User from '#models/user'
import { getFeed } from '#services/feed'

test.group('Feed data', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('returns an empty feed', async ({ assert }) => {
    const feed = await getFeed(1)
    assert.lengthOf(feed.posts, 0)
    assert.equal(feed.meta.total, 0)
  })

  test('orders posts from all users by time, then ID, and exposes public fields', async ({
    assert,
  }) => {
    const a = await User.create({
      username: 'first_user',
      email: 'first@example.com',
      password: 'password123',
    })
    const b = await User.create({
      username: 'second_user',
      email: 'second@example.com',
      password: 'password123',
    })
    const old = await a.related('posts').create({ imageUrl: '/uploads/old.jpg', caption: 'old' })
    const first = await a.related('posts').create({ imageUrl: '/uploads/first.jpg' })
    const latest = await b
      .related('posts')
      .create({ imageUrl: '/uploads/latest.jpg', caption: 'new' })
    const time = DateTime.fromISO('2026-01-02T12:00:00Z')
    await db
      .from('posts')
      .where('id', old.id)
      .update({ created_at: time.minus({ days: 1 }).toSQL() })
    await db.from('posts').whereIn('id', [first.id, latest.id]).update({ created_at: time.toSQL() })

    const feed = await getFeed(1)
    assert.deepEqual(
      feed.posts.map((post) => post.id),
      [latest.id, first.id, old.id]
    )
    assert.deepEqual(
      feed.posts.map((post) => post.author.username),
      ['second_user', 'first_user', 'first_user']
    )
    assert.equal(feed.posts[0].caption, 'new')
    assert.notInclude(JSON.stringify(feed), 'second@example.com')
  })

  test('returns at most 20 posts per page without duplicates across pages', async ({ assert }) => {
    const user = await User.create({
      username: 'feed_user',
      email: 'feed@example.com',
      password: 'password123',
    })
    for (let i = 0; i < 21; i++)
      await user.related('posts').create({ imageUrl: `/uploads/${i}.jpg` })
    const page1 = await getFeed(1)
    const page2 = await getFeed(2)
    assert.lengthOf(page1.posts, 20)
    assert.lengthOf(page2.posts, 1)
    assert.equal(page1.meta.total, 21)
    assert.equal(page1.meta.lastPage, 2)
    assert.notInclude(
      page1.posts.map((post) => post.id),
      page2.posts[0].id
    )
  })
})
