import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { updateProfileValidator } from '#validators/profile'

export default class ProfilesController {
  async show({ params, inertia, auth }: HttpContext) {
    const user = await User.findByOrFail('username', params.username)
    const posts = await user
      .related('posts')
      .query()
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
    return inertia.render('profile', {
      profile: {
        username: user.username,
        fullName: user.fullName,
        bio: user.bio,
        canEdit: user.id === auth.getUserOrFail().id,
        posts: posts.map((post) => ({
          id: post.id,
          imageUrl: post.imageUrl,
          caption: post.caption,
        })),
      },
    })
  }

  async update({ request, auth, response }: HttpContext) {
    const values = await request.validateUsing(updateProfileValidator)
    const user = auth.getUserOrFail()
    user.fullName = values.fullName || null
    user.bio = values.bio || null
    await user.save()
    return response.redirect().toRoute('users.show', { username: user.username })
  }
}
