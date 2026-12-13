import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import { feedReturnPath } from '#services/feed_return_path'

export default class LikesController {
  async store({ params, auth, request, response }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    await db
      .table('likes')
      .insert({
        user_id: auth.getUserOrFail().id,
        post_id: post.id,
        created_at: new Date(),
      })
      .onConflict(['user_id', 'post_id'])
      .ignore()
    return response.redirect().toPath(feedReturnPath(request.input('returnTo')))
  }

  async destroy({ params, auth, request, response }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    await db
      .from('likes')
      .where('user_id', auth.getUserOrFail().id)
      .where('post_id', post.id)
      .delete()
    return response.redirect().toPath(feedReturnPath(request.input('returnTo')))
  }
}
