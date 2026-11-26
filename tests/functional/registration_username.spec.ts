import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { signupValidator } from '#validators/user'

test.group('Registration usernames', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  const details = {
    fullName: null,
    email: 'new-user@example.com',
    password: 'password123',
    passwordConfirmation: 'password123',
  }

  test('normalizes a valid username', async ({ assert }) => {
    const result = await signupValidator.validate({ ...details, username: 'New_User' })
    assert.equal(result.username, 'new_user')
    const { passwordConfirmation, ...payload } = result
    const user = await User.create(payload)
    const savedUser = await User.findOrFail(user.id)
    assert.equal(savedUser.username, 'new_user')
  })

  test('rejects invalid usernames', async ({ assert }) => {
    for (const username of ['', 'ab', 'bad-name', 'a'.repeat(31)]) {
      await assert.rejects(() => signupValidator.validate({ ...details, username }))
    }
  })

  test('rejects usernames already in use, including different casing', async ({ assert }) => {
    await User.create({
      email: 'existing@example.com',
      password: 'password123',
      username: 'existing',
    })
    await assert.rejects(() => signupValidator.validate({ ...details, username: 'EXISTING' }))
  })
})
