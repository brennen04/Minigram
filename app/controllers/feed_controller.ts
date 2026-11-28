import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import { getFeed, type FeedCursor } from '#services/feed'

export default class FeedController {
  async index({ request, response, inertia, auth }: HttpContext) {
    const { cursorTime, cursorId } = request.qs()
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

    const feed = await getFeed(auth.getUserOrFail().id, cursor)
    return inertia.render('feed', { feed })
  }
}
