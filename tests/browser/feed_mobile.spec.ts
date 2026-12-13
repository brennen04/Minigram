import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Feed on narrow screens', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('centers the feed and keeps post controls within the card', async ({
    assert,
    browserContext,
  }) => {
    const user = await User.create({
      username: 'mobile_feed',
      email: 'mobile-feed@example.com',
      password: 'password123',
    })
    await user.related('posts').create({ imageUrl: '/uploads/missing.jpg', caption: 'Mobile post' })
    await user.related('posts').create({ imageUrl: '/minigram-logo.png', caption: 'x'.repeat(128) })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(user)
    const page = await browserContext.newPage()
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`http://127.0.0.1:${address.port}/users/${user.username}`)
    await page.locator('img[alt^="Photo shared"]').first().waitFor()
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }))
    assert.isAtMost(widths.scroll, widths.viewport)
    for (const width of [320, 340, 390]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(`http://127.0.0.1:${address.port}/feed`)
      const main = await page.locator('main').boundingBox()
      const card = page.locator('[data-slot="card"]').filter({ hasText: 'Mobile post' })
      const bounds = await card.boundingBox()
      const like = await card.getByRole('button', { name: 'Like post' }).boundingBox()
      const comments = await card.getByRole('button', { name: 'View 0 comments' }).boundingBox()
      if (!main || !bounds || !like || !comments) throw new Error('Missing feed elements')
      const body = await page.locator('body').boundingBox()
      if (!body) throw new Error('Missing page body')
      const brand = await page.getByRole('link', { name: 'MiniGram' }).boundingBox()
      const feed = await page.getByRole('link', { name: 'Feed', exact: true }).boundingBox()
      const profile = await page.getByRole('link', { name: 'View your profile' }).boundingBox()
      const logout = await page.getByRole('button', { name: 'Logout' }).boundingBox()
      if (!brand || !feed || !profile || !logout) throw new Error('Missing header controls')
      assert.isAtMost(brand.x + brand.width, feed.x)
      assert.isAtMost(feed.x + feed.width, profile.x)
      assert.isAtMost(profile.x + profile.width, logout.x)
      assert.isAtMost(logout.x + logout.width, body.x + body.width)
      assert.isBelow(Math.abs(main.x - body.x - (body.x + body.width - main.x - main.width)), 2)
      assert.isAtLeast(like.x, bounds.x)
      assert.isAtMost(comments.x + comments.width, bounds.x + bounds.width)
      assert.isAtMost(comments.y + comments.height, bounds.y + bounds.height)
    }
  })
})
