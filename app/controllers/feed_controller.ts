import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import { getFeed, type FeedCursor } from '#services/feed'
import Post from '#models/post'
import Comment from '#models/comment'

export default class FeedController {
  async index({ request, response, inertia, auth }: HttpContext) {
    const { cursorTime, cursorId, commentsPost } = request.qs()
    let cursor: FeedCursor | undefined

    if (cursorTime !== undefined || cursorId !== undefined) {
      if (
        typeof cursorTime !== 'string' ||
        cursorTime.length > 40 ||
        !DateTime.fromSQL(cursorTime, { setZone: true }).isValid ||
        typeof cursorId !== 'string' ||
        !/^[1-9]\d{0,15}$/.test(cursorId) ||
        !Number.isSafeInteger(Number(cursorId))
      ) {
        return response.badRequest('Invalid feed cursor')
      }
      cursor = { createdAt: cursorTime, id: Number(cursorId) }
    }

    const user = auth.getUserOrFail()
    let selectedComments = null
    if (commentsPost !== undefined) {
      if (
        typeof commentsPost !== 'string' ||
        !/^[1-9]\d{0,15}$/.test(commentsPost) ||
        !Number.isSafeInteger(Number(commentsPost))
      ) {
        return response.badRequest('Invalid post id')
      }
      const post = await Post.findOrFail(Number(commentsPost))
      const comments = await Comment.query()
        .where('post_id', post.id)
        .preload('author')
        .orderBy('created_at', 'asc')
        .orderBy('id', 'asc')
      selectedComments = {
        postId: post.id,
        comments: comments.map((comment) => ({
          id: comment.id,
          content: comment.content,
          createdAt: comment.createdAt.toISO(),
          username: comment.author.username,
          canDelete: comment.userId === user.id,
        })),
      }
    }
    return inertia.render('feed', { feed: () => getFeed(user.id, cursor), selectedComments })
  }
}
