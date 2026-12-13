import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { getFollowList } from '#services/follow_list'

test.group('Follow lists', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('returns public profiles in the correct direction, including empty lists', async ({
    assert,
  }) => {
    const alice = await User.create({
      username: 'list_alice',
      email: 'list-alice@example.com',
      password: 'password123',
    })
    const bob = await User.create({
      username: 'list_bob',
      email: 'list-bob@example.com',
      password: 'password123',
      avatarUrl: '/uploads/avatar.png',
    })
    const carol = await User.create({
      username: 'list_carol',
      email: 'list-carol@example.com',
      password: 'password123',
    })
    await db.table('follows').multiInsert([
      { follower_id: bob.id, following_id: alice.id, created_at: new Date() },
      { follower_id: alice.id, following_id: carol.id, created_at: new Date() },
    ])
    assert.deepEqual(await getFollowList(alice.id, 'followers'), {
      users: [{ id: bob.id, username: bob.username, avatarUrl: bob.avatarUrl }],
      nextCursor: null,
    })
    assert.deepEqual(await getFollowList(alice.id, 'following'), {
      users: [{ id: carol.id, username: carol.username, avatarUrl: null }],
      nextCursor: null,
    })
    assert.deepEqual(await getFollowList(bob.id, 'followers'), { users: [], nextCursor: null })
    assert.deepEqual(await getFollowList(carol.id, 'following'), { users: [], nextCursor: null })
  })

  test('paginates followers without duplicates when relationships change', async ({ assert }) => {
    const owner = await User.create({
      username: 'list_owner',
      email: 'list-owner@example.com',
      password: 'password123',
    })
    const ids: number[] = []
    for (let index = 0; index < 23; index++) {
      const user = await User.create({
        username: `person_${index}`,
        email: `person-${index}@example.com`,
        password: 'password123',
      })
      ids.push(user.id)
    }
    await db
      .table('follows')
      .multiInsert(
        ids.map((id) => ({ follower_id: id, following_id: owner.id, created_at: new Date() }))
      )
    await db
      .table('follows')
      .multiInsert(
        ids.map((id) => ({ follower_id: owner.id, following_id: id, created_at: new Date() }))
      )
    const first = await getFollowList(owner.id, 'followers')
    assert.deepEqual(
      first.users.map((user) => user.id),
      ids.slice(0, 20)
    )
    assert.equal(first.nextCursor, ids[19])
    await db.from('follows').where('follower_id', ids[19]).where('following_id', owner.id).delete()
    const second = await getFollowList(owner.id, 'followers', first.nextCursor!)
    assert.deepEqual(
      second.users.map((user) => user.id),
      ids.slice(20)
    )
    assert.isNull(second.nextCursor)
    const followingFirst = await getFollowList(owner.id, 'following')
    const followingSecond = await getFollowList(owner.id, 'following', followingFirst.nextCursor!)
    assert.deepEqual(
      [...followingFirst.users, ...followingSecond.users].map((user) => user.id),
      ids
    )
    assert.isNull(followingSecond.nextCursor)
  })
})
