/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'
import { join } from 'node:path'
import uploads from '#config/uploads'

router.on('/').renderInertia('home', {}).as('home')

router
  .get('/uploads/:filename', ({ params, response }) => {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/.test(
        params.filename
      )
    ) {
      return response.notFound()
    }

    response.header('X-Content-Type-Options', 'nosniff')
    return response.download(join(uploads.path, params.filename))
  })
  .as('uploads.show')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.get('feed', [() => import('#controllers/feed_controller'), 'index']).as('feed.index')
    router
      .patch('settings/profile', [() => import('#controllers/profiles_controller'), 'update'])
      .as('profile.update')
    router
      .post('settings/profile/avatar', [
        () => import('#controllers/profiles_controller'),
        'uploadAvatar',
      ])
      .as('profile.avatar.store')
    router
      .delete('settings/profile/avatar', [
        () => import('#controllers/profiles_controller'),
        'removeAvatar',
      ])
      .as('profile.avatar.destroy')
    router
      .get('users/:username', [() => import('#controllers/profiles_controller'), 'show'])
      .as('users.show')
    router
      .get('users/:username/posts/:id', [
        () => import('#controllers/profile_feed_controller'),
        'show',
      ])
      .as('users.posts.show')
    router
      .post('users/:id/follow', [() => import('#controllers/follows_controller'), 'store'])
      .as('follows.store')
    router
      .delete('users/:id/follow', [() => import('#controllers/follows_controller'), 'destroy'])
      .as('follows.destroy')
    router.post('logout', [controllers.Session, 'destroy'])
    router.post('posts', [() => import('#controllers/posts_controller'), 'store']).as('posts.store')
    router
      .patch('posts/:id', [() => import('#controllers/posts_controller'), 'update'])
      .as('posts.update')
    router
      .delete('posts/:id', [() => import('#controllers/posts_controller'), 'destroy'])
      .as('posts.destroy')
    router
      .post('posts/:id/comments', [() => import('#controllers/comments_controller'), 'store'])
      .as('comments.store')
    router
      .patch('comments/:id', [() => import('#controllers/comments_controller'), 'update'])
      .as('comments.update')
    router
      .delete('comments/:id', [() => import('#controllers/comments_controller'), 'destroy'])
      .as('comments.destroy')
    router
      .post('posts/:id/likes', [() => import('#controllers/likes_controller'), 'store'])
      .as('likes.store')
    router
      .delete('posts/:id/likes', [() => import('#controllers/likes_controller'), 'destroy'])
      .as('likes.destroy')
  })
  .use(middleware.auth())
