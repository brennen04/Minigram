import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

export default class FollowsController {
  async store({ params, auth, response }: HttpContext) {
    const target = await User.findOrFail(params.id)
    const follower = auth.getUserOrFail()
    if (target.id === follower.id) return response.badRequest('You cannot follow yourself')

    await db
      .table('follows')
      .insert({
        follower_id: follower.id,
        following_id: target.id,
        created_at: new Date(),
      })
      .onConflict(['follower_id', 'following_id'])
      .ignore()
    return response.redirect().toRoute('users.show', { username: target.username })
  }

  async destroy({ params, auth, response }: HttpContext) {
    const target = await User.findOrFail(params.id)
    await db
      .from('follows')
      .where('follower_id', auth.getUserOrFail().id)
      .where('following_id', target.id)
      .delete()
    return response.redirect().toRoute('users.show', { username: target.username })
  }
}
