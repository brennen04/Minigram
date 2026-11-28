import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import uploads from '#config/uploads'
import { createPostValidator } from '#validators/post'
import { errors } from '@vinejs/vine'

export default class PostsController {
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
