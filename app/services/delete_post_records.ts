import db from '@adonisjs/lucid/services/db'

/** Delete a post and its related database records as one operation. */
export async function deletePostRecords(postId: number) {
  await db.transaction(async (trx) => {
    await trx.from('likes').where('post_id', postId).delete()
    await trx.from('comments').where('post_id', postId).delete()
    await trx.from('posts').where('id', postId).delete()
  })
}
