import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

test.group('Profile fields', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('defaults to empty fields and persists a bio and avatar path', async ({ assert }) => {
    const user = await User.create({
      username: 'profile_fields',
      email: 'profile-fields@example.com',
      password: 'password123',
    })
    const before = await db.from('users').where('id', user.id).first()
    assert.isNull(before.bio)
    assert.isNull(before.avatar_url)

    const bio = 'a'.repeat(64)
    await db.from('users').where('id', user.id).update({ bio, avatar_url: '/uploads/avatar.png' })
    const after = await db.from('users').where('id', user.id).first()
    assert.equal(after.bio, bio)
    assert.equal(after.avatar_url, '/uploads/avatar.png')
  })
})
