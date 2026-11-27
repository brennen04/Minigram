import Post from '#models/post'

export type FeedCursor = { createdAt: string; id: number }
const batchSize = 20

/** Retrieve posts older than the last post from the previous batch. */
export async function getFeed(cursor?: FeedCursor) {
  const query = Post.query()
    .select('posts.*', 'posts.created_at as cursor_created_at')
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
      author: { username: post.author.username },
    })),
    nextCursor:
      results.length > batchSize && last
        ? { createdAt: String(last.$extras.cursor_created_at), id: last.id }
        : null,
  }
}
