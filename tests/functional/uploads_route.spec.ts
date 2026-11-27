import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import server from '@adonisjs/core/services/server'
import uploads from '#config/uploads'

test.group('Public post images', () => {
  test('serves a public image and rejects invalid or missing filenames', async ({ assert }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}/uploads/`
    const filename = `${randomUUID()}.png`
    const path = join(uploads.path, filename)
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=',
      'base64'
    )
    await mkdir(uploads.path, { recursive: true })
    await writeFile(path, png)
    try {
      const response = await fetch(base + filename)
      assert.equal(response.status, 200)
      assert.include(response.headers.get('content-type') || '', 'image/png')
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), png)
      const invalid = await fetch(base + 'not-an-image.txt')
      const missing = await fetch(base + `${randomUUID()}.png`)
      assert.equal(invalid.status, 404)
      assert.equal(missing.status, 404)
    } finally {
      await unlink(path)
    }
  })
})
