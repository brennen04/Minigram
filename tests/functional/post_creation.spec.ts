import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import { mkdtemp, readdir, readFile, rm, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import uploads from '#config/uploads'
import User from '#models/user'
import Post from '#models/post'
import app from '@adonisjs/core/services/app'
import { loginTestUser } from '#tests/support/http_session'
import { tinyPng } from '#tests/support/image_fixture'

test.group('Post creation', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('an authenticated user can create a post with a real image', async ({ assert }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const url = `http://127.0.0.1:${address.port}`
    const page = await fetch(`${url}/signup`)
    const cookies = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Missing CSRF token')
    const signup = await fetch(`${url}/signup`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice(11)),
      },
      body: JSON.stringify({
        username: 'post_author',
        fullName: null,
        email: 'author@example.com',
        password: 'password123',
        passwordConfirmation: 'password123',
      }),
    })
    assert.equal(signup.status, 302)
    const session = signup.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const token = session.find((cookie) => cookie.startsWith('XSRF-TOKEN=')) || xsrf
    const cookieHeader = [
      ...cookies.filter(
        (cookie) => !session.some((item) => item.split('=')[0] === cookie.split('=')[0])
      ),
      ...session,
    ].join('; ')
    const png = tinyPng
    const form = new FormData()
    form.append('image', new Blob([png], { type: 'image/png' }), 'photo.png')
    form.append('caption', 'Hello')
    const result = await fetch(`${url}/posts`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Cookie': cookieHeader, 'X-XSRF-TOKEN': decodeURIComponent(token.slice(11)) },
      body: form,
    })
    assert.equal(result.status, 302)
    assert.equal(result.headers.get('location'), '/feed')
    const author = await User.findByOrFail('username', 'post_author')
    const post = await Post.findByOrFail('userId', author.id)
    const file = join(uploads.path, post.imageUrl.replace('/uploads/', ''))
    try {
      assert.equal(post.caption, 'Hello')
      assert.deepEqual(await readFile(file), png)
      const fake = new FormData()
      fake.append('image', new Blob(['not an image'], { type: 'image/png' }), 'fake.png')
      const invalid = await fetch(`${url}/posts`, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'Cookie': cookieHeader,
          'X-XSRF-TOKEN': decodeURIComponent(token.slice(11)),
          'Accept': 'application/json',
        },
        body: fake,
      })
      assert.equal(invalid.status, 422)
      const posts = await Post.all()
      assert.lengthOf(posts, 1)
      const withoutCaption = new FormData()
      withoutCaption.append('image', new Blob([png], { type: 'image/png' }), 'photo.png')
      withoutCaption.append('caption', '')
      const emptyResult = await fetch(`${url}/posts`, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'Cookie': cookieHeader,
          'X-XSRF-TOKEN': decodeURIComponent(token.slice(11)),
          'Accept': 'application/json',
        },
        body: withoutCaption,
      })
      assert.equal(emptyResult.status, 302)
      const allPosts = await Post.query().orderBy('id', 'desc')
      assert.lengthOf(allPosts, 2)
      assert.isNull(allPosts[0].caption)
      await unlink(join(uploads.path, allPosts[0].imageUrl.replace('/uploads/', '')))
    } finally {
      await unlink(file)
    }
  })

  test('removes the uploaded image when saving the post fails', async ({ assert }) => {
    const user = await User.create({
      username: 'failed_post_author',
      email: 'failed-post-author@example.com',
      password: 'password123',
    })
    const session = await loginTestUser(user.email, 'password123')
    const originalPath = uploads.path
    const testPath = await mkdtemp(app.makePath('test-post-uploads-'))
    uploads.path = testPath
    try {
      await db.rawQuery(`CREATE TRIGGER block_post_insert BEFORE INSERT ON posts
        BEGIN SELECT RAISE(ABORT, 'test blocked post insert'); END`)
      const form = new FormData()
      form.append('image', new Blob([tinyPng], { type: 'image/png' }), 'photo.png')
      const response = await fetch(`${session.baseUrl}/posts`, {
        method: 'POST',
        headers: session.headers,
        body: form,
        redirect: 'manual',
      })

      assert.equal(response.status, 500)
      assert.include(await response.text(), 'test blocked post insert')
      assert.lengthOf(await user.related('posts').query(), 0)
      assert.deepEqual(await readdir(testPath), [])
    } finally {
      uploads.path = originalPath
      await rm(testPath, { recursive: true, force: true })
    }
  })
})
