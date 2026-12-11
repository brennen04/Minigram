import Post from '#models/post'

/** Find the post and check whether the signed-in user owns it. */
export async function authorizePostDeletion(postId: number, userId: number) {
  const post = await Post.find(postId)
  if (!post) return { status: 'not_found' } as const
  if (post.userId !== userId) return { status: 'forbidden' } as const
  return { status: 'allowed', post } as const
}
