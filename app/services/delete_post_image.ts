import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import uploads from '#config/uploads'

/** Remove a locally stored post image, or do nothing if it is already gone. */
export async function deletePostImage(imageUrl: string) {
  const match =
    /^\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|jpeg|png|webp))$/.exec(
      imageUrl
    )
  if (!match) throw new Error('Invalid post image path')

  try {
    await unlink(join(uploads.path, match[1]))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}
