/// <reference lib="dom" />

import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import Comment from '#models/comment'
import User from '#models/user'

test.group('Feed comments in the browser', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('edits an own comment inline and keeps the discussion count', async ({
    assert,
    browserContext,
  }) => {
    const user = await User.create({
      username: 'browser_edit',
      email: 'browser-edit@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'browser_other',
      email: 'browser-other@example.com',
      password: 'password123',
    })
    const post = await user.related('posts').create({ imageUrl: '/uploads/a.png' })
    await Comment.createMany([
      { userId: user.id, postId: post.id, content: 'My original comment' },
      { userId: other.id, postId: post.id, content: 'Someone else' },
    ])
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(user)
    const page = await browserContext.newPage()
    page.setDefaultTimeout(10000)
    await page.goto(`http://127.0.0.1:${address.port}/feed`)
    await page.getByRole('button', { name: 'View 2 comments' }).click()
    const dialog = page.getByRole('dialog', { name: 'Comments' })
    await dialog.getByText('My original comment').waitFor()
    assert.equal(await dialog.getByRole('button', { name: 'Edit your comment' }).count(), 1)
    await dialog.getByRole('button', { name: 'Edit your comment' }).click()
    await dialog.getByLabel('Edit your comment').fill('  Updated comment  ')
    await dialog.getByRole('button', { name: 'Save', exact: true }).click()
    await dialog.getByText('Updated comment', { exact: true }).waitFor()
    await dialog.getByRole('button', { name: 'Close comments' }).click()
    assert.equal(await page.getByRole('button', { name: 'View 2 comments' }).count(), 1)
    await page.reload()
    await page.getByRole('button', { name: 'View 2 comments' }).click()
    await dialog.getByText('Updated comment', { exact: true }).waitFor()
  })

  test('ignores an earlier discussion response {scenario}')
    .with([
      { scenario: 'while the current discussion is loading', currentStillLoading: true },
      { scenario: 'after the current discussion renders', currentStillLoading: false },
    ])
    .run(async ({ assert, browserContext }, { currentStillLoading }) => {
      const user = await User.create({
        username: 'browser_comments',
        email: 'browser-comments@example.com',
        password: 'password123',
      })
      const postA = await user.related('posts').create({ imageUrl: '/uploads/a.png' })
      const postB = await user.related('posts').create({ imageUrl: '/uploads/b.png' })
      await Comment.create({ userId: user.id, postId: postA.id, content: 'Comment on A' })
      await Comment.createMany([
        { userId: user.id, postId: postB.id, content: 'First comment on B' },
        { userId: user.id, postId: postB.id, content: 'Second comment on B' },
      ])
      const address = server.getNodeServer()?.address()
      if (!address || typeof address === 'string') throw new Error('Test server is not listening')
      await browserContext.loginAs(user)
      const page = await browserContext.newPage()
      page.setDefaultTimeout(10000)
      const firstRequest = Promise.withResolvers<void>()
      const currentRequest = Promise.withResolvers<void>()
      const isDiscussion = (url: URL, postId: number) =>
        url.searchParams.get('commentsPost') === String(postId)
      await page.route(
        (url) => isDiscussion(url, postA.id),
        async (route) => {
          await firstRequest.promise
          await route.continue()
        }
      )
      await page.route(
        (url) => isDiscussion(url, postB.id),
        async (route) => {
          await currentRequest.promise
          await route.continue()
        }
      )

      try {
        await page.goto(`http://127.0.0.1:${address.port}/feed`)
        await page.evaluate((postId) => {
          document.addEventListener('inertia:finish', (event) => {
            const { visit } = (event as CustomEvent<{ visit: { url: URL } }>).detail
            if (visit.url.searchParams.get('commentsPost') === String(postId)) {
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  document.body.dataset.delayedDiscussionFinished = 'true'
                })
              })
            }
          })
        }, postA.id)
        const dialog = page.getByRole('dialog', { name: 'Comments' })
        const requestedA = page.waitForRequest((request) =>
          isDiscussion(new URL(request.url()), postA.id)
        )
        await page.getByRole('button', { name: 'View 1 comments', exact: true }).click()
        await dialog.getByRole('status').filter({ hasText: 'Loading comments…' }).waitFor()
        await requestedA
        await dialog.getByRole('button', { name: 'Close comments' }).click()
        await dialog.waitFor({ state: 'hidden' })
        const requestedB = page.waitForRequest((request) =>
          isDiscussion(new URL(request.url()), postB.id)
        )
        await page.getByRole('button', { name: 'View 2 comments', exact: true }).click()
        await requestedB
        const commentOnB = dialog.getByText('Second comment on B', { exact: true })
        if (!currentStillLoading) {
          currentRequest.resolve()
          await commentOnB.waitFor()
        }

        firstRequest.resolve()
        await page.locator('body[data-delayed-discussion-finished="true"]').waitFor()

        if (currentStillLoading) {
          assert.isTrue(await dialog.getByRole('status').isVisible())
          assert.equal(await dialog.getByText('Comment on A', { exact: true }).count(), 0)
          currentRequest.resolve()
          await commentOnB.waitFor()
        }
        assert.deepEqual(await dialog.getByText(/comment on [AB]$/).allTextContents(), [
          'First comment on B',
          'Second comment on B',
        ])
      } finally {
        firstRequest.resolve()
        currentRequest.resolve()
      }
    })
})
