import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Profile feed navigation', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('opens the chosen post and scrolls to newer and older posts', async ({
    assert,
    browserContext,
  }) => {
    const user = await User.create({
      username: 'profile_scroll',
      email: 'profile-scroll@example.com',
      password: 'password123',
    })
    const posts = []
    for (let index = 0; index < 61; index++) {
      posts.push(
        await user
          .related('posts')
          .create({ imageUrl: '/uploads/missing.jpg', caption: `Post ${index}` })
      )
    }
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(user)
    const page = await browserContext.newPage()
    await page.goto(`http://127.0.0.1:${address.port}/users/${user.username}`)
    await page.getByRole('link', { name: 'View post by profile_scroll' }).nth(30).click()
    await page.waitForURL(`**/users/${user.username}/posts/${posts[30].id}`)
    const selected = page.locator('[data-profile-post]').filter({ hasText: 'Post 30' })
    await selected.waitFor()
    assert.isTrue(
      await selected.evaluate((element) => Math.abs(element.getBoundingClientRect().top) < 100)
    )
    await page.getByText('Post 50', { exact: true }).scrollIntoViewIfNeeded()
    await page.getByText('Post 60', { exact: true }).waitFor()
    await page.getByText('Post 10', { exact: true }).scrollIntoViewIfNeeded()
    await page.getByText('Post 0', { exact: true }).waitFor()
    await page.getByRole('link', { name: "Back to @profile_scroll's profile" }).click()
    await page.waitForURL(`**/users/${user.username}`)
  })
})
