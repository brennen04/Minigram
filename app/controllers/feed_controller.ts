import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import { getFeed, type FeedCursor } from '#services/feed'
import Post from '#models/post'
import { getPostComments } from '#services/post_comments'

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
      selectedComments = await getPostComments(post.id, user.id)
    }
    return inertia.render('feed', { feed: () => getFeed(user.id, cursor), selectedComments })
  }
}
