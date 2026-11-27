import { test } from '@japa/runner'
import { MultipartFileFactory } from '@adonisjs/bodyparser/factories'
import { createPostValidator } from '#validators/post'

test.group('Post validation', () => {
  const image = (extname = 'jpg', size = 1024) =>
    new MultipartFileFactory().merge({ extname, size }).create()

  test('accepts supported images and an optional caption up to 128 characters', async () => {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      await createPostValidator.validate({ image: image(ext), caption: 'a'.repeat(128) })
    }
    await createPostValidator.validate({ image: image() })
  })

  test('rejects missing, unsupported, or oversized images and long captions', async ({
    assert,
  }) => {
    for (const input of [
      {},
      { image: image('gif') },
      { image: image('jpg', 6 * 1024 * 1024) },
      { image: image(), caption: 'a'.repeat(129) },
    ]) {
      await assert.rejects(() => createPostValidator.validate(input))
    }
  })
})
