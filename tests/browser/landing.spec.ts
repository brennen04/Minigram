/// <reference lib="dom" />

import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Landing page', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('shows the landing page and working navigation at desktop and mobile widths', async ({
    assert,
    browserContext,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const page = await browserContext.newPage()
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(base)
      await page.getByRole('heading', { name: 'A little space for your big moments.' }).waitFor()
      const image = page.getByRole('img', { name: 'A person smiling while holding their phone' })
      await image.waitFor()
      assert.isTrue(
        await image.evaluate(
          (element) =>
            element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0
        )
      )
      const body = await page.locator('body').boundingBox()
      const action = await page.getByRole('link', { name: 'Create an account' }).boundingBox()
      if (!body || !action) throw new Error('Missing landing page elements')
      assert.isAtLeast(action.x, body.x)
      assert.isAtMost(action.x + action.width, body.x + body.width)
    }
    await page.getByRole('link', { name: 'Create an account' }).click()
    await page.waitForURL('**/signup')
    const user = await User.create({
      username: 'landing_user',
      email: 'landing@example.com',
      password: 'password123',
    })
    await browserContext.loginAs(user)
    await page.goto(base)
    await page.getByRole('link', { name: 'Explore your feed' }).click()
    await page.waitForURL('**/feed')
  })
})
