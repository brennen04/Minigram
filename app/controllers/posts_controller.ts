import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import uploads from '#config/uploads'
import { createPostValidator, updatePostCaptionValidator } from '#validators/post'
import Post from '#models/post'
import { errors } from '@vinejs/vine'
import { authorizePostDeletion } from '#services/authorize_post_deletion'
import { deletePostRecords } from '#services/delete_post_records'
import { deletePostImage } from '#services/delete_post_image'
import { feedReturnPath } from '#services/feed_return_path'

export default class PostsController {
  async update({ params, auth, request, response }: HttpContext) {
    const post = await Post.find(params.id)
    if (!post) return response.notFound()
    if (post.userId !== auth.getUserOrFail().id) return response.forbidden()
    const { caption } = await request.validateUsing(updatePostCaptionValidator)
    post.caption = caption || null
    await post.save()
    return response.redirect().toPath(feedReturnPath(request.input('returnTo')))
  }

  async destroy({ params, auth, request, response, logger }: HttpContext) {
    const result = await authorizePostDeletion(params.id, auth.getUserOrFail().id)
    if (result.status === 'not_found') return response.notFound()
    if (result.status === 'forbidden') return response.forbidden()

    const imageUrl = result.post.imageUrl
    await deletePostRecords(result.post.id)
    try {
      await deletePostImage(imageUrl)
    } catch (error) {
      logger.error({ err: error, imageUrl }, 'Failed to clean up deleted post image')
    }
    const returnTo = feedReturnPath(request.input('returnTo'))
    if (
      returnTo !== '/feed' &&
      Number(returnTo.slice(returnTo.lastIndexOf('/') + 1)) === result.post.id
    ) {
      return response.redirect().toRoute('users.show', { username: auth.getUserOrFail().username })
    }
    return response.redirect().toPath(returnTo)
  }

  async store({ request, response, auth }: HttpContext) {
    const { image, caption } = await request.validateUsing(createPostValidator)
    const bytes = await readFile(image.tmpPath!)
    const isPng = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    const isJpeg = bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
    const isWebp =
      bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'
    const extension = isPng ? 'png' : isJpeg ? 'jpg' : isWebp ? 'webp' : null
    if (!extension) {
      throw new errors.E_VALIDATION_ERROR([
        { field: 'image', rule: 'file', message: 'Please select a valid image.' },
      ])
    }

    await mkdir(uploads.path, { recursive: true })
    const filename = `${randomUUID()}.${extension}`
    await image.move(uploads.path, { name: filename, overwrite: false })
    try {
      await auth
        .getUserOrFail()
        .related('posts')
        .create({ imageUrl: `/uploads/${filename}`, caption: caption || null })
    } catch (error) {
      await unlink(join(uploads.path, filename))
      throw error
    }
    return response.redirect().toRoute('feed.index')
  }
}
