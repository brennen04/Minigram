import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Login page', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('shows the centered form on mobile and logs in', async ({ assert, browserContext }) => {
    const user = await User.create({
      username: 'login_design',
      email: 'login-design@example.com',
      password: 'password123',
    })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const page = await browserContext.newPage()
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`http://127.0.0.1:${address.port}/login`)
    await page.getByRole('heading', { name: 'Welcome back.' }).waitFor()
    const panel = await page.locator('.login-panel').boundingBox()
    const body = await page.locator('body').boundingBox()
    if (!panel || !body) throw new Error('Missing login form')
    assert.isAtLeast(panel.x, body.x)
    assert.isAtMost(panel.x + panel.width, body.x + body.width)
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.waitForURL('**/')
    await page.getByRole('link', { name: 'Explore your feed' }).waitFor()
  })
})
