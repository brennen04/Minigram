import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { access, mkdir, rmdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import uploads from '#config/uploads'
import { deletePostImage } from '#services/delete_post_image'

test.group('Post image deletion', () => {
  test('removes a local image and accepts an already missing image', async ({ assert }) => {
    await mkdir(uploads.path, { recursive: true })
    const filename = `${randomUUID()}.png`
    const path = join(uploads.path, filename)
    await writeFile(path, 'test image')
    try {
      await deletePostImage(`/uploads/${filename}`)
      await assert.rejects(() => access(path))
      await deletePostImage(`/uploads/${filename}`)
    } finally {
      await unlink(path).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
    }
  })

  test('rejects paths outside the expected upload URL format', async ({ assert }) => {
    const filename = `${randomUUID()}.png`
    for (const path of [
      `/uploads/../${filename}`,
      `/uploads\\${filename}`,
      `https://example.com/uploads/${filename}`,
      '/uploads/not-a-uuid.png',
    ]) {
      await assert.rejects(() => deletePostImage(path), 'Invalid post image path')
    }
  })

  test('reports file errors other than a missing file', async ({ assert }) => {
    await mkdir(uploads.path, { recursive: true })
    const filename = `${randomUUID()}.png`
    const path = join(uploads.path, filename)
    await mkdir(path)
    try {
      await assert.rejects(() => deletePostImage(`/uploads/${filename}`))
    } finally {
      await rmdir(path)
    }
  })
})
