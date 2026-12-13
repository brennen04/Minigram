/// <reference lib="dom" />

import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import Comment from '#models/comment'
import { randomUUID } from 'node:crypto'

test.group('Profile feed navigation', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('deletes other posts in place and returns to profile after deleting the selected post', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'delete_profile',
      email: 'delete-profile@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'delete_viewer',
      email: 'delete-viewer@example.com',
      password: 'password123',
    })
    const selected = await owner
      .related('posts')
      .create({ imageUrl: `/uploads/${randomUUID()}.png`, caption: 'Selected photo' })
    const another = await owner
      .related('posts')
      .create({ imageUrl: `/uploads/${randomUUID()}.png`, caption: 'Another photo' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const path = `/users/${owner.username}/posts/${selected.id}`
    await browserContext.loginAs(other)
    const page = await browserContext.newPage()
    await page.goto(base + path)
    assert.equal(await page.getByRole('button', { name: 'Post options' }).count(), 0)
    await browserContext.loginAs(owner)
    await page.goto(base + path)
    const anotherCard = page.locator('[data-profile-post]').filter({ hasText: 'Another photo' })
    await anotherCard.getByRole('button', { name: 'Post options' }).click()
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Delete this post?' })
      .getByRole('button', { name: 'Delete post' })
      .click()
    await anotherCard.waitFor({ state: 'detached' })
    assert.equal(page.url(), base + path)
    assert.isNull((await db.from('posts').where('id', another.id).first()) ?? null)
    const selectedCard = page.locator('[data-profile-post]').filter({ hasText: 'Selected photo' })
    await selectedCard.getByRole('button', { name: 'Post options' }).click()
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Delete this post?' })
      .getByRole('button', { name: 'Delete post' })
      .click()
    await page.waitForURL(`**/users/${owner.username}`)
    assert.isNull((await db.from('posts').where('id', selected.id).first()) ?? null)
    await page.reload()
    await page.getByText('No posts yet.').waitFor()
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

  test('likes and unlikes on both feeds and keeps state on failure', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'like_owner',
      email: 'like-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'like_viewer',
      email: 'like-viewer@example.com',
      password: 'password123',
    })
    const post = await owner
      .related('posts')
      .create({ imageUrl: '/uploads/missing.jpg', caption: 'Like test post' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(viewer)
    const page = await browserContext.newPage()
    const base = `http://127.0.0.1:${address.port}`
    await page.goto(`${base}/users/${owner.username}/posts/${post.id}`)
    const card = page.locator('[data-profile-post]').filter({ hasText: 'Like test post' })
    await card.getByRole('button', { name: 'Like post', exact: true }).click()
    await card.getByRole('button', { name: 'Unlike post', exact: true }).waitFor()
    assert.equal(await card.getByText('1 like', { exact: true }).count(), 1)
    assert.equal(page.url(), `${base}/users/${owner.username}/posts/${post.id}`)
    await page.reload()
    await card.getByRole('button', { name: 'Unlike post', exact: true }).waitFor()
    await card.getByRole('button', { name: 'Unlike post', exact: true }).click()
    await card.getByRole('button', { name: 'Like post', exact: true }).waitFor()
    await page.route(`**/posts/${post.id}/likes`, (route) => route.abort('failed'), { times: 1 })
    await card.getByRole('button', { name: 'Like post', exact: true }).click()
    await page.getByText('Could not update your like. Please try again.').waitFor()
    assert.equal(await card.getByText('0 likes', { exact: true }).count(), 1)
    assert.lengthOf(await db.from('likes').where('post_id', post.id), 0)
    await page.goto(`${base}/feed`)
    await page.getByRole('button', { name: 'Like post', exact: true }).click()
    await page.getByRole('button', { name: 'Unlike post', exact: true }).waitFor()
    assert.lengthOf(await db.from('likes').where('post_id', post.id), 1)
  })

  test('opens comments on the profile feed without leaving the page', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'comment_owner',
      email: 'comment-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'comment_viewer',
      email: 'comment-viewer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/missing.jpg' })
    await Comment.create({ userId: viewer.id, postId: post.id, content: 'A profile comment' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(viewer)
    const page = await browserContext.newPage()
    const url = `http://127.0.0.1:${address.port}/users/${owner.username}/posts/${post.id}`
    await page.goto(url)
    await page.getByRole('button', { name: 'View 1 comments' }).click()
    const dialog = page.getByRole('dialog', { name: 'Comments' })
    await dialog.getByText('A profile comment').waitFor()
    assert.equal(page.url(), url)
    assert.equal(await dialog.getByRole('button', { name: 'Delete your comment' }).count(), 1)
    assert.equal(await dialog.getByLabel('Add a comment').count(), 1)
  })

  test('creates and deletes comments on both feeds and handles request failure', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'action_owner',
      email: 'action-owner@example.com',
      password: 'password123',
    })
    const viewer = await User.create({
      username: 'action_viewer',
      email: 'action-viewer@example.com',
      password: 'password123',
    })
    const post = await owner.related('posts').create({ imageUrl: '/uploads/missing.jpg' })
    await Comment.create({ userId: owner.id, postId: post.id, content: 'Owner comment' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(viewer)
    const page = await browserContext.newPage()
    const base = `http://127.0.0.1:${address.port}`
    for (const path of [`/users/${owner.username}/posts/${post.id}`, '/feed']) {
      await page.goto(base + path)
      await page.getByRole('button', { name: 'View 1 comments' }).click()
      const dialog = page.getByRole('dialog', { name: 'Comments' })
      await dialog.getByText('Owner comment').waitFor()
      assert.equal(await dialog.getByRole('button', { name: 'Delete your comment' }).count(), 0)
      await dialog.getByLabel('Add a comment').fill('My comment')
      await dialog.getByRole('button', { name: 'Post', exact: true }).click()
      await dialog.getByText('My comment', { exact: true }).waitFor()
      await page.locator('button[aria-label="View 2 comments"]').waitFor({ state: 'attached' })
      assert.equal(page.url(), base + path)
      await dialog.getByRole('button', { name: 'Delete your comment' }).click()
      await dialog.getByText('My comment', { exact: true }).waitFor({ state: 'hidden' })
      await dialog.getByText('Owner comment').waitFor()
      await page.locator('button[aria-label="View 1 comments"]').waitFor({ state: 'attached' })
      assert.lengthOf(await Comment.query().where('user_id', viewer.id), 0)
      await page.route(`**/posts/${post.id}/comments`, (route) => route.abort('failed'), {
        times: 1,
      })
      await dialog.getByLabel('Add a comment').fill('Retry me')
      await dialog.getByRole('button', { name: 'Post', exact: true }).click()
      await dialog
        .getByRole('alert')
        .filter({ hasText: 'Connection failed. Please try again.' })
        .waitFor()
      assert.equal(await dialog.getByLabel('Add a comment').inputValue(), 'Retry me')
      assert.lengthOf(await Comment.query().where('user_id', viewer.id), 0)
    }
  })

  test('ignores a late comment response after opening another post', async ({
    assert,
    browserContext,
  }) => {
    const owner = await User.create({
      username: 'race_owner',
      email: 'race-owner@example.com',
      password: 'password123',
    })
    const first = await owner
      .related('posts')
      .create({ imageUrl: '/uploads/missing.jpg', caption: 'First post' })
    const second = await owner
      .related('posts')
      .create({ imageUrl: '/uploads/missing.jpg', caption: 'Second post' })
    await Comment.create({ userId: owner.id, postId: first.id, content: 'First discussion' })
    await Comment.create({ userId: owner.id, postId: second.id, content: 'Second discussion' })
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    await browserContext.loginAs(owner)
    const page = await browserContext.newPage()
    const release = Promise.withResolvers<void>()
    const intercepted = Promise.withResolvers<void>()
    await page.route(
      (url) => url.searchParams.get('commentsPost') === String(first.id),
      async (route) => {
        intercepted.resolve()
        await release.promise
        await route.continue()
      }
    )
    try {
      await page.goto(`http://127.0.0.1:${address.port}/users/${owner.username}/posts/${first.id}`)
      await page.evaluate((postId) => {
        document.addEventListener('inertia:finish', (event) => {
          const { visit } = (event as CustomEvent<{ visit: { url: URL } }>).detail
          if (visit.url.searchParams.get('commentsPost') === String(postId)) {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                document.body.dataset.profileCommentsFinished = 'true'
              })
            )
          }
        })
      }, first.id)
      await page
        .locator('[data-profile-post]')
        .filter({ hasText: 'First post' })
        .getByRole('button', { name: 'View 1 comments' })
        .click()
      await intercepted.promise
      const dialog = page.getByRole('dialog', { name: 'Comments' })
      await dialog.getByRole('button', { name: 'Close comments' }).click()
      await page
        .locator('[data-profile-post]')
        .filter({ hasText: 'Second post' })
        .getByRole('button', { name: 'View 1 comments' })
        .click()
      await dialog.getByText('Second discussion').waitFor()
      release.resolve()
      await page.locator('body[data-profile-comments-finished="true"]').waitFor()
      assert.equal(await dialog.getByText('First discussion').count(), 0)
      assert.equal(await dialog.getByText('Second discussion').count(), 1)
    } finally {
      release.resolve()
    }
  })
})
