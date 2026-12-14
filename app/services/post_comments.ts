import Comment from '#models/comment'

export async function getPostComments(postId: number, viewerId: number) {
  const comments = await Comment.query()
    .where('post_id', postId)
    .preload('author')
    .orderBy('created_at', 'asc')
    .orderBy('id', 'asc')
  return {
    postId,
    comments: comments.map((comment) => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt.toISO(),
      username: comment.author.username,
      avatarUrl: comment.author.avatarUrl,
      canDelete: comment.userId === viewerId,
    })),
  }
}
