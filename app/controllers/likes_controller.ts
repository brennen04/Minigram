import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'

export default class LikesController {
  async store({ params, auth, response }: HttpContext) {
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
    return response.redirect().toRoute('feed.index')
  }

  async destroy({ params, auth, response }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    await db
      .from('likes')
      .where('user_id', auth.getUserOrFail().id)
      .where('post_id', post.id)
      .delete()
    return response.redirect().toRoute('feed.index')
  }
}
