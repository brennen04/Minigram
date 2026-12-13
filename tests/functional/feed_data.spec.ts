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
    assert.isNull(feed.nextCursor)
  })

  test('reports counts and each viewer’s own likes, including their own posts', async ({
    assert,
  }) => {
    const a = await User.create({
      username: 'viewer_a',
      email: 'a@example.com',
      password: 'password123',
    })
    const b = await User.create({
      username: 'viewer_b',
      email: 'b@example.com',
      password: 'password123',
    })
    const post = await a.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
    const empty = await b.related('posts').create({ imageUrl: '/uploads/empty.jpg' })
    await db.table('likes').multiInsert([
      { user_id: a.id, post_id: post.id, created_at: new Date() },
      { user_id: b.id, post_id: post.id, created_at: new Date() },
      { user_id: b.id, post_id: empty.id, created_at: new Date() },
    ])
    const forA = await getFeed(a.id)
    const forB = await getFeed(b.id)
    const find = (feed: typeof forA, id: number) => feed.posts.find((item) => item.id === id)!
    assert.equal(find(forA, post.id).likesCount, 2)
    assert.isTrue(find(forA, post.id).isLikedByCurrentUser)
    assert.isTrue(find(forB, post.id).isLikedByCurrentUser)
    assert.isTrue(find(forA, post.id).canDelete)
    assert.isFalse(find(forB, post.id).canDelete)
    assert.equal(find(forA, empty.id).likesCount, 1)
    assert.isFalse(find(forA, empty.id).isLikedByCurrentUser)
    assert.isTrue(find(forB, empty.id).isLikedByCurrentUser)
    await db.from('likes').where('post_id', empty.id).delete()
    const noLikes = await getFeed(a.id)
    assert.equal(find(noLikes, empty.id).likesCount, 0)
    assert.isFalse(find(noLikes, empty.id).isLikedByCurrentUser)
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
    const first = await a.related('posts').create({ imageUrl: '/uploads/first.jpg' })
    const latest = await b
      .related('posts')
      .create({ imageUrl: '/uploads/latest.jpg', caption: 'new' })
    const old = await a.related('posts').create({ imageUrl: '/uploads/old.jpg', caption: 'old' })
    const time = DateTime.fromISO('2026-01-02T12:00:00Z')
    await db
      .from('posts')
      .where('id', old.id)
      .update({ created_at: time.minus({ days: 1 }).toSQL() })
    await db.from('posts').whereIn('id', [first.id, latest.id]).update({ created_at: time.toSQL() })

    const feed = await getFeed(a.id)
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
    const ids: number[] = []
    for (let i = 0; i < 21; i++) {
      const post = await user.related('posts').create({ imageUrl: `/uploads/${i}.jpg` })
      ids.push(post.id)
    }
    await db.from('posts').whereIn('id', ids).update({ created_at: '2026-01-02 12:00:00.000' })
    const page1 = await getFeed(user.id)
    assert.isNotNull(page1.nextCursor)
    const newest = await user.related('posts').create({ imageUrl: '/uploads/new.jpg' })
    await db.from('posts').where('id', page1.nextCursor!.id).delete()
    const page2 = await getFeed(user.id, page1.nextCursor!)
    assert.lengthOf(page1.posts, 20)
    assert.lengthOf(page2.posts, 1)
    assert.isNull(page2.nextCursor)
    assert.equal(page2.posts[0].id, ids[0])
    assert.notInclude(
      page2.posts.map((post) => post.id),
      newest.id
    )
    assert.notInclude(
      page1.posts.map((post) => post.id),
      page2.posts[0].id
    )
  })

  test('returns all posts in order when timestamps tie across three pages', async ({ assert }) => {
    const user = await User.create({
      username: 'feed_ties',
      email: 'feed-ties@example.com',
      password: 'password123',
    })
    const timestampGroups = [
      '2026-01-03 12:00:00.000',
      '2026-01-02 12:00:00.000',
      '2026-01-01 12:00:00.000',
    ]
    const idsByTimestamp: number[][] = [[], [], []]
    // Interleave the IDs so ordering by ID alone cannot produce the expected result.
    for (let index = 0; index < 41; index++) {
      const groupIndex = index % timestampGroups.length
      const post = await user.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
      await db
        .from('posts')
        .where('id', post.id)
        .update({ created_at: timestampGroups[groupIndex] })
      idsByTimestamp[groupIndex].unshift(post.id)
    }
    const expectedIds = idsByTimestamp.flat()

    const first = await getFeed(user.id)
    if (!first.nextCursor) throw new Error('Expected a cursor for the second page')
    const second = await getFeed(user.id, first.nextCursor)
    if (!second.nextCursor) throw new Error('Expected a cursor for the third page')
    const third = await getFeed(user.id, second.nextCursor)

    assert.deepEqual(
      first.posts.map((post) => post.id),
      expectedIds.slice(0, 20)
    )
    assert.deepEqual(
      second.posts.map((post) => post.id),
      expectedIds.slice(20, 40)
    )
    assert.deepEqual(
      third.posts.map((post) => post.id),
      expectedIds.slice(40)
    )
    assert.isNull(third.nextCursor)
  })
})
