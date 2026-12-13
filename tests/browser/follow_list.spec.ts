import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Profile follow lists', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('opens lists on another profile, loads more, and follows profile links', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'list_owner',
      email: 'list-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'list_viewer',
      email: 'list-viewer@example.com',
      password: 'password123',
    })
    const ids = []
    for (let i = 0; i < 21; i++) {
      const user = await User.create({
        username: `person_${i}`,
        email: `person-${i}@example.com`,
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
      .insert({ follower_id: owner.id, following_id: viewer.id, created_at: new Date() })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(viewer)
    const page = await browserContext.newPage()
    await page.setViewportSize({ width: 340, height: 800 })
    await page.goto(`http://127.0.0.1:${address.port}/users/${owner.username}`)
    await page.getByRole('button', { name: '21 followers' }).click()
    const dialog = page.getByRole('dialog', { name: 'Followers' })
    await dialog.getByRole('link', { name: '@person_0' }).waitFor()
    assert.equal(await dialog.getByRole('link').count(), 20)
    await dialog.getByRole('button', { name: 'Load more' }).click()
    await dialog.getByRole('link', { name: '@person_20' }).waitFor()
    assert.equal(await dialog.getByRole('link').count(), 21)
    await dialog.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: '1 following' }).click()
    const following = page.getByRole('dialog', { name: 'Following' })
    await following.getByRole('link', { name: '@list_viewer' }).click()
    await page.waitForURL('**/users/list_viewer')
    await page.getByRole('button', { name: '1 followers' }).click()
    await page
      .getByRole('dialog', { name: 'Followers' })
      .getByRole('link', { name: '@list_owner' })
      .waitFor()
    await page
      .getByRole('dialog', { name: 'Followers' })
      .getByRole('button', { name: 'Close' })
      .click()
    await page.route(
      (url) => url.searchParams.get('followList') === 'following',
      (route) => route.abort('failed'),
      { times: 1 }
    )
    await page.getByRole('button', { name: '0 following' }).click()
    const empty = page.getByRole('dialog', { name: 'Following' })
    await empty.getByRole('alert').getByText('Could not load people.').waitFor()
    await empty.getByRole('button', { name: 'Try again' }).click()
    await empty.getByText('Not following anyone yet.').waitFor()
  })
})
