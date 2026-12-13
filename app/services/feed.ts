import Post from '#models/post'
import db from '@adonisjs/lucid/services/db'

export type FeedCursor = { createdAt: string; id: number }
const batchSize = 20

function feedQuery(userId: number) {
  return Post.query()
    .select('posts.*', 'posts.created_at as cursor_created_at')
    .select(db.raw('(select count(*) from likes where likes.post_id = posts.id) as likes_count'))
    .select(
      db.raw('(select count(*) from comments where comments.post_id = posts.id) as comments_count')
    )
    .select(
      db.raw(
        'exists (select 1 from likes where likes.post_id = posts.id and likes.user_id = ?) as liked_by_user',
        [userId]
      )
    )
    .preload('author')
}

function serializePost(post: Post, userId: number) {
  return {
    id: post.id,
    imageUrl: post.imageUrl,
    caption: post.caption,
    createdAt: post.createdAt.toISO(),
    author: { username: post.author.username, avatarUrl: post.author.avatarUrl },
    canDelete: post.userId === userId,
    likesCount: Number(post.$extras.likes_count),
    commentsCount: Number(post.$extras.comments_count),
    isLikedByCurrentUser: Boolean(post.$extras.liked_by_user),
  }
}

function cursorFor(post: Post): FeedCursor {
  return { createdAt: String(post.$extras.cursor_created_at), id: post.id }
}

/** Retrieve posts older than the last post from the previous batch. */
export async function getFeed(userId: number, cursor?: FeedCursor) {
  const query = feedQuery(userId)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .limit(batchSize + 1)

  if (cursor) {
    query.where((older) => {
      older.where('created_at', '<', cursor.createdAt).orWhere((sameTime) => {
        sameTime.where('created_at', cursor.createdAt).where('id', '<', cursor.id)
      })
    })
  }

  const results = await query
  const batch = results.slice(0, batchSize)
  const last = batch.at(-1)
  return {
    posts: batch.map((post) => serializePost(post, userId)),
    nextCursor: results.length > batchSize && last ? cursorFor(last) : null,
  }
}

/** Load one profile's posts on either side of a cursor, nearest first. */
export async function getProfileFeedPage(
  viewerId: number,
  ownerId: number,
  cursor: FeedCursor,
  direction: 'newer' | 'older'
) {
  const comparison = direction === 'newer' ? '>' : '<'
  const order = direction === 'newer' ? 'asc' : 'desc'
  const results = await feedQuery(viewerId)
    .where('posts.user_id', ownerId)
    .where((query) => {
      query.where('posts.created_at', comparison, cursor.createdAt).orWhere((sameTime) => {
        sameTime
          .where('posts.created_at', cursor.createdAt)
          .where('posts.id', comparison, cursor.id)
      })
    })
    .orderBy('posts.created_at', order)
    .orderBy('posts.id', order)
    .limit(batchSize + 1)
  const batch = results.slice(0, batchSize)
  const last = batch.at(-1)
  const nextCursor = results.length > batchSize && last ? cursorFor(last) : null
  if (direction === 'newer') batch.reverse()
  return { posts: batch.map((post) => serializePost(post, viewerId)), nextCursor }
}

/** Start a profile feed at a post belonging to that profile. */
export async function getProfileFeed(viewerId: number, ownerId: number, selectedPostId: number) {
  const selected = await feedQuery(viewerId)
    .where('posts.user_id', ownerId)
    .where('posts.id', selectedPostId)
    .firstOrFail()
  const cursor = cursorFor(selected)
  const [newer, older] = await Promise.all([
    getProfileFeedPage(viewerId, ownerId, cursor, 'newer'),
    getProfileFeedPage(viewerId, ownerId, cursor, 'older'),
  ])
  return {
    posts: [...newer.posts, serializePost(selected, viewerId), ...older.posts],
    newerCursor: newer.nextCursor,
    olderCursor: older.nextCursor,
  }
}
