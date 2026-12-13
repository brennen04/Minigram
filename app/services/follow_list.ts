import db from '@adonisjs/lucid/services/db'

type FollowListKind = 'followers' | 'following'
const batchSize = 20

export async function getFollowList(userId: number, kind: FollowListKind, afterId?: number) {
  const ownerColumn = kind === 'followers' ? 'follows.following_id' : 'follows.follower_id'
  const personColumn = kind === 'followers' ? 'follows.follower_id' : 'follows.following_id'
  const query = db
    .from('follows')
    .join('users', 'users.id', personColumn)
    .where(ownerColumn, userId)
    .select('users.id', 'users.username', 'users.avatar_url')
    .orderBy('users.id', 'asc')
    .limit(batchSize + 1)

  if (afterId !== undefined) query.where('users.id', '>', afterId)
  const rows = await query
  const batch = rows.slice(0, batchSize)
  return {
    users: batch.map((user) => ({
      id: Number(user.id),
      username: String(user.username),
      avatarUrl: user.avatar_url as string | null,
    })),
    nextCursor: rows.length > batchSize ? Number(batch[batch.length - 1].id) : null,
  }
}
