import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import User from '#models/user'
import { getProfileFeed, getProfileFeedPage } from '#services/feed'

export default class ProfileFeedController {
  async show({ params, request, response, inertia, auth }: HttpContext) {
    if (!/^[1-9]\d{0,15}$/.test(params.id) || !Number.isSafeInteger(Number(params.id))) {
      return response.notFound()
    }
    const owner = await User.findByOrFail('username', params.username)
    const viewerId = auth.getUserOrFail().id
    const selectedId = Number(params.id)
    const { direction, cursorTime, cursorId } = request.qs()
    if (direction !== undefined || cursorTime !== undefined || cursorId !== undefined) {
      if (
        (direction !== 'newer' && direction !== 'older') ||
        typeof cursorTime !== 'string' ||
        cursorTime.length > 40 ||
        !DateTime.fromSQL(cursorTime, { setZone: true }).isValid ||
        typeof cursorId !== 'string' ||
        !/^[1-9]\d{0,15}$/.test(cursorId) ||
        !Number.isSafeInteger(Number(cursorId))
      )
        return response.badRequest('Invalid profile feed cursor')
      await owner.related('posts').query().where('id', selectedId).firstOrFail()
      return inertia.render('profile_feed', {
        username: owner.username,
        selectedId,
        feed: () => getProfileFeed(viewerId, owner.id, selectedId),
        page: () =>
          getProfileFeedPage(
            viewerId,
            owner.id,
            { createdAt: cursorTime, id: Number(cursorId) },
            direction
          ),
      })
    }
    return inertia.render('profile_feed', {
      username: owner.username,
      selectedId,
      feed: () => getProfileFeed(viewerId, owner.id, selectedId),
    })
  }
}
