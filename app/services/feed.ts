import Post from '#models/post'
import db from '@adonisjs/lucid/services/db'

export type FeedCursor = { createdAt: string; id: number }
const batchSize = 20

/** Retrieve posts older than the last post from the previous batch. */
export async function getFeed(userId: number, cursor?: FeedCursor) {
  const query = Post.query()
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
    posts: batch.map((post) => ({
      id: post.id,
      imageUrl: post.imageUrl,
      caption: post.caption,
      createdAt: post.createdAt.toISO(),
      author: { username: post.author.username, avatarUrl: post.author.avatarUrl },
      canDelete: post.userId === userId,
      likesCount: Number(post.$extras.likes_count),
      commentsCount: Number(post.$extras.comments_count),
      isLikedByCurrentUser: Boolean(post.$extras.liked_by_user),
    })),
    nextCursor:
      results.length > batchSize && last
        ? { createdAt: String(last.$extras.cursor_created_at), id: last.id }
        : null,
  }
}
