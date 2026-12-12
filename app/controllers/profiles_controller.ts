import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { updateProfileValidator } from '#validators/profile'
import { avatarValidator } from '#validators/avatar'
import uploads from '#config/uploads'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { errors } from '@vinejs/vine'
import { deletePostImage } from '#services/delete_post_image'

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
        avatarUrl: user.avatarUrl,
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

  async uploadAvatar({ request, auth, response, logger }: HttpContext) {
    const { image } = await request.validateUsing(avatarValidator)
    const bytes = await readFile(image.tmpPath!)
    const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    const jpeg = bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
    const webp =
      bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'
    const extension = png ? 'png' : jpeg ? 'jpg' : webp ? 'webp' : null
    if (!extension)
      throw new errors.E_VALIDATION_ERROR([
        { field: 'image', rule: 'file', message: 'Please select a valid image.' },
      ])
    await mkdir(uploads.path, { recursive: true })
    const filename = `${randomUUID()}.${extension}`
    await image.move(uploads.path, { name: filename, overwrite: false })
    const user = auth.getUserOrFail()
    const previous = user.avatarUrl
    user.avatarUrl = `/uploads/${filename}`
    try {
      await user.save()
    } catch (error) {
      await unlink(join(uploads.path, filename))
      throw error
    }
    if (previous) {
      try {
        await deletePostImage(previous)
      } catch (error) {
        logger.error({ err: error, imageUrl: previous }, 'Failed to clean up old avatar')
      }
    }
    return response.redirect().toRoute('users.show', { username: user.username })
  }

  async removeAvatar({ auth, response, logger }: HttpContext) {
    const user = auth.getUserOrFail()
    const previous = user.avatarUrl
    user.avatarUrl = null
    await user.save()
    if (previous) {
      try {
        await deletePostImage(previous)
      } catch (error) {
        logger.error({ err: error, imageUrl: previous }, 'Failed to clean up old avatar')
      }
    }
    return response.redirect().toRoute('users.show', { username: user.username })
  }
}
