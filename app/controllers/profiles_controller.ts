import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'

export default class ProfilesController {
  async show({ params, inertia }: HttpContext) {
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
        posts: posts.map((post) => ({
          id: post.id,
          imageUrl: post.imageUrl,
          caption: post.caption,
        })),
      },
    })
  }
}
