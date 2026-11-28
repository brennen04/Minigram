import type { HttpContext } from '@adonisjs/core/http'
import Post from '#models/post'
import Comment from '#models/comment'
import { createCommentValidator } from '#validators/comment'

export default class CommentsController {
  async store({ params, auth, request, response }: HttpContext) {
    const post = await Post.findOrFail(params.id)
    const { content } = await request.validateUsing(createCommentValidator)
    await post.related('comments').create({ userId: auth.getUserOrFail().id, content })
    return response.redirect().toRoute('feed.index')
  }

  async destroy({ params, auth, response }: HttpContext) {
    const comment = await Comment.findOrFail(params.id)
    if (comment.userId !== auth.getUserOrFail().id) return response.forbidden()
    await comment.delete()
    return response.redirect().toRoute('feed.index')
  }
}
