import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'

function returnPath(value: unknown): string {
  if (typeof value === 'string' && /^\/users\/[a-z0-9_]{3,30}\/posts\/[1-9]\d{0,15}$/.test(value)) {
    const id = value.slice(value.lastIndexOf('/') + 1)
    if (Number.isSafeInteger(Number(id))) return value
  }
  return '/feed'
}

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
    return response.redirect().toPath(returnPath(request.input('returnTo')))
  }

  async destroy({ params, auth, request, response }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    await db
      .from('likes')
      .where('user_id', auth.getUserOrFail().id)
      .where('post_id', post.id)
      .delete()
    return response.redirect().toPath(returnPath(request.input('returnTo')))
  }
}
