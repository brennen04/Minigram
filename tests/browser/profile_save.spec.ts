import { test } from '@japa/runner'
import { access, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import uploads from '#config/uploads'
import User from '#models/user'
import { tinyPng } from '#tests/support/image_fixture'

test.group('Profile save in the browser', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('retries the text update without uploading the saved photo again', async ({
    assert,
    browserContext,
  }) => {
    const user = await User.create({
      username: 'browser_profile',
      email: 'browser-profile@example.com',
      password: 'password123',
      fullName: 'Original name',
    })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(user)
    const page = await browserContext.newPage()
    page.setDefaultTimeout(10000)
    const uploadedPaths = new Set<string>()
    let uploadsSent = 0
    await page.route('**/settings/profile/avatar', async (route) => {
      if (route.request().method() === 'POST') uploadsSent++
      await route.continue()
    })
    await page.route('**/settings/profile', (route) => route.abort('failed'), { times: 1 })
    try {
      await page.goto(`http://127.0.0.1:${address.port}/users/${user.username}`)
      await page.getByRole('button', { name: 'Edit profile' }).click()
      const dialog = page.getByRole('dialog', { name: 'Edit profile' })
      await dialog.getByLabel('Full name').fill('Updated name')
      await dialog.getByLabel('Profile photo').setInputFiles({
        name: 'avatar.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      })
      await dialog.getByRole('button', { name: 'Save', exact: true }).click()
      await dialog
        .getByRole('alert')
        .filter({ hasText: 'Connection failed. Please try again.' })
        .waitFor()
      await user.refresh()
      const savedAvatar = user.avatarUrl
      if (!savedAvatar) throw new Error('The avatar should have been saved before the text request')
      const avatarPath = join(uploads.path, basename(savedAvatar))
      uploadedPaths.add(avatarPath)
      await access(avatarPath)
      assert.equal(user.fullName, 'Original name')
      assert.equal(uploadsSent, 1)
      assert.equal(await dialog.getByLabel('Full name').inputValue(), 'Updated name')

      await dialog.getByRole('button', { name: 'Save', exact: true }).click()
      await dialog.waitFor({ state: 'hidden' })
      await page.getByRole('heading', { name: 'Updated name' }).waitFor()
      await user.refresh()
      assert.equal(user.fullName, 'Updated name')
      assert.equal(user.avatarUrl, savedAvatar)
      assert.equal(uploadsSent, 1)
    } finally {
      await user.refresh()
      if (user.avatarUrl) uploadedPaths.add(join(uploads.path, basename(user.avatarUrl)))
      for (const path of uploadedPaths) {
        await unlink(path).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== 'ENOENT') throw error
        })
      }
    }
  })
})
