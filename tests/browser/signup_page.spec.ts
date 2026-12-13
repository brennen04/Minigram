import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Sign-up page', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('shows field guidance and permits sign-up without a full name on mobile', async ({
    assert,
    browserContext,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const page = await browserContext.newPage()
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`http://127.0.0.1:${address.port}/signup`)
    await page
      .getByText('All fields are required unless marked optional.', { exact: false })
      .waitFor()
    await page.getByLabel('Username').fill('signup_mobile')
    await page.getByLabel('Email').fill('signup-mobile@example.com')
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByLabel('Confirm password').fill('password123')
    assert.equal(await page.getByLabel('Full name (optional)').inputValue(), '')
    await page.getByRole('button', { name: 'Sign up' }).click()
    await page.waitForURL('**/')
    const user = await User.findByOrFail('username', 'signup_mobile')
    assert.isNull(user.fullName)
  })
})
