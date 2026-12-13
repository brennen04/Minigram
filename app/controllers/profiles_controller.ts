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
import db from '@adonisjs/lucid/services/db'
import { getFollowList } from '#services/follow_list'

export default class ProfilesController {
  async show({ params, inertia, auth, request, response }: HttpContext) {
    const user = await User.findByOrFail('username', params.username)
    const viewer = auth.getUserOrFail()
    const { followList, afterId } = request.qs()
    if (followList !== undefined || afterId !== undefined) {
      if (
        (followList !== 'followers' && followList !== 'following') ||
        (afterId !== undefined &&
          (typeof afterId !== 'string' ||
            !/^[1-9]\d{0,15}$/.test(afterId) ||
            !Number.isSafeInteger(Number(afterId))))
      )
        return response.badRequest('Invalid follow list request')
    }
    const [followers, following, relationship] = await Promise.all([
      db.from('follows').where('following_id', user.id).count('* as total').first(),
      db.from('follows').where('follower_id', user.id).count('* as total').first(),
      db.from('follows').where('follower_id', viewer.id).where('following_id', user.id).first(),
    ])
    const posts = await user
      .related('posts')
      .query()
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
    return inertia.render('profile', {
      followList:
        followList === 'followers' || followList === 'following'
          ? () =>
              getFollowList(
                user.id,
                followList,
                afterId === undefined ? undefined : Number(afterId)
              )
          : null,
      profile: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        canEdit: user.id === viewer.id,
        followersCount: Number(followers?.total ?? 0),
        followingCount: Number(following?.total ?? 0),
        isFollowing: Boolean(relationship),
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
