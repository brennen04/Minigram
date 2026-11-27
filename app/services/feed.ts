import Post from '#models/post'

/** Load one page of public posts, with a stable order when timestamps match. */
export async function getFeed(page: number) {
  const results = await Post.query()
    .preload('author')
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .paginate(page, 20)

  return {
    posts: results.all().map((post) => ({
      id: post.id,
      imageUrl: post.imageUrl,
      caption: post.caption,
      createdAt: post.createdAt.toISO(),
      author: { username: post.author.username },
    })),
    meta: {
      currentPage: results.currentPage,
      lastPage: results.lastPage,
      total: results.total,
    },
  }
}
