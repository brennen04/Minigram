import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { getProfileFeed, getProfileFeedPage } from '#services/feed'

test.group('Profile feed data', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('paginates both directions across timestamp ties and excludes other users', async ({
    assert,
  }) => {
    const owner = await User.create({
      username: 'feed_owner',
      email: 'feed-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'feed_viewer',
      email: 'feed-viewer@example.com',
      password: 'password123',
    })
    const ids: number[] = []
    for (let index = 0; index < 61; index++) {
      const post = await owner.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
      ids.unshift(post.id)
    }
    await db.from('posts').whereIn('id', ids).update({ created_at: '2026-01-02 12:00:00.000' })
    const other = await viewer.related('posts').create({ imageUrl: '/uploads/other.jpg' })
    await db.from('posts').where('id', other.id).update({ created_at: '2026-01-02 12:00:00.000' })
    const selectedId = ids[30]
    await db
      .table('likes')
      .insert({ user_id: viewer.id, post_id: selectedId, created_at: new Date() })
    const initial = await getProfileFeed(viewer.id, owner.id, selectedId)
    assert.deepEqual(
      initial.posts.map((post) => post.id),
      ids.slice(10, 51)
    )
    assert.isTrue(initial.posts[20].isLikedByCurrentUser)
    assert.equal(initial.posts[20].likesCount, 1)
    assert.isFalse(initial.posts[20].canDelete)
    assert.exists(initial.newerCursor)
    assert.exists(initial.olderCursor)
    const newer = await getProfileFeedPage(viewer.id, owner.id, initial.newerCursor!, 'newer')
    const older = await getProfileFeedPage(viewer.id, owner.id, initial.olderCursor!, 'older')
    assert.deepEqual(
      [...newer.posts, ...initial.posts, ...older.posts].map((post) => post.id),
      ids
    )
    assert.isNull(newer.nextCursor)
    assert.isNull(older.nextCursor)
    await assert.rejects(() => getProfileFeed(viewer.id, owner.id, other.id))
    await assert.rejects(() => getProfileFeed(viewer.id, owner.id, 999999))
  })

  test('handles a profile with just the selected post', async ({ assert }) => {
    const user = await User.create({
      username: 'single_post',
      email: 'single-post@example.com',
      password: 'password123',
    })
    const post = await user.related('posts').create({ imageUrl: '/uploads/photo.jpg' })
    const feed = await getProfileFeed(user.id, user.id, post.id)
    assert.deepEqual(
      feed.posts.map((item) => item.id),
      [post.id]
    )
    assert.isTrue(feed.posts[0].canDelete)
    assert.isNull(feed.newerCursor)
    assert.isNull(feed.olderCursor)
  })
})
