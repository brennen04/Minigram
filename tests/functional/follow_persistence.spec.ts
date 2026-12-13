import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

test.group('Follow persistence', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('stores directional follows and enforces unique and valid users', async ({ assert }) => {
    const alice = await User.create({
      username: 'follow_alice',
      email: 'follow-alice@example.com',
      password: 'password123',
    })
    const bob = await User.create({
      username: 'follow_bob',
      email: 'follow-bob@example.com',
      password: 'password123',
    })
    const follow = { follower_id: alice.id, following_id: bob.id, created_at: new Date() }

    await db.table('follows').insert(follow)
    assert.lengthOf(await db.from('follows').where('follower_id', alice.id), 1)
    assert.lengthOf(await db.from('follows').where('following_id', bob.id), 1)
    await assert.rejects(() => db.table('follows').insert(follow))
    await assert.rejects(() => db.table('follows').insert({ ...follow, follower_id: 999999 }))
    await assert.rejects(() => db.table('follows').insert({ ...follow, following_id: 999999 }))
    await db.table('follows').insert({ ...follow, follower_id: bob.id, following_id: alice.id })
    assert.lengthOf(await db.from('follows'), 2)
  })
})
