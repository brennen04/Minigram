import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'
import Comment from '#models/comment'

test.group('Feed route', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('requires authentication, returns batches, and rejects invalid cursors', async ({
    assert,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const guest = await fetch(`${base}/feed`, { redirect: 'manual' })
    assert.equal(guest.status, 302)
    assert.include(guest.headers.get('location') || '', '/login')

    const user = await User.create({
      username: 'feed_author',
      email: 'feed@example.com',
      password: 'password123',
      avatarUrl: '/uploads/avatar.png',
    })
    for (let i = 0; i < 21; i++)
      await user.related('posts').create({ imageUrl: `/uploads/${i}.jpg` })
    const ownPost = await user.related('posts').query().orderBy('id', 'desc').firstOrFail()
    await db
      .table('likes')
      .insert({ user_id: user.id, post_id: ownPost.id, created_at: new Date() })
    await Comment.create({ userId: user.id, postId: ownPost.id, content: 'Hello' })
    user.avatarUrl = '/uploads/updated-avatar.png'
    await user.save()
    const loginPage = await fetch(`${base}/login`)
    const cookies = loginPage.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const html = await loginPage.text()
    const pageData = html.match(
      /<script data-page="app" type="application\/json">(.*?)<\/script>/s
    )?.[1]
    if (!pageData) throw new Error('Missing Inertia page data')
    const version = (JSON.parse(pageData) as { version: string }).version
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Missing CSRF token')
    const login = await fetch(`${base}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice(11)),
      },
      body: JSON.stringify({ email: 'feed@example.com', password: 'password123' }),
    })
    assert.equal(login.status, 302)
    const updated = login.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const cookie = [
      ...cookies.filter(
        (item) => !updated.some((next) => next.split('=')[0] === item.split('=')[0])
      ),
      ...updated,
    ].join('; ')
    const headers = {
      'Cookie': cookie,
      'X-Inertia': 'true',
      'X-Inertia-Version': version,
      'Accept': 'text/html',
    }
    const firstResponse = await fetch(`${base}/feed`, { headers })
    assert.equal(firstResponse.status, 200)
    const first = (await firstResponse.json()) as {
      component: string
      props: {
        user: { avatarUrl: string | null }
        feed: {
          posts: {
            id: number
            author: { username: string; avatarUrl: string | null }
            likesCount: number
            commentsCount: number
            isLikedByCurrentUser: boolean
          }[]
          nextCursor: { createdAt: string; id: number }
        }
      }
    }
    assert.equal(first.component, 'feed')
    assert.equal(first.props.user.avatarUrl, '/uploads/updated-avatar.png')
    assert.lengthOf(first.props.feed.posts, 20)
    assert.equal(first.props.feed.posts[0].author.avatarUrl, '/uploads/updated-avatar.png')
    const likedPost = first.props.feed.posts.find((post) => post.id === ownPost.id)
    assert.equal(likedPost?.likesCount, 1)
    assert.equal(likedPost?.commentsCount, 1)
    assert.equal(first.props.feed.posts.find((post) => post.id !== ownPost.id)?.commentsCount, 0)
    assert.isTrue(likedPost?.isLikedByCurrentUser)
    const commentsResponse = await fetch(`${base}/feed?commentsPost=${ownPost.id}`, { headers })
    assert.equal(commentsResponse.status, 200)
    const commentsPage = (await commentsResponse.json()) as {
      props: {
        selectedComments: {
          postId: number
          comments: {
            content: string
            username: string
            avatarUrl: string | null
            canDelete: boolean
          }[]
        }
      }
    }
    assert.equal(commentsPage.props.selectedComments.postId, ownPost.id)
    assert.equal(commentsPage.props.selectedComments.comments[0].content, 'Hello')
    assert.equal(commentsPage.props.selectedComments.comments[0].username, user.username)
    assert.equal(
      commentsPage.props.selectedComments.comments[0].avatarUrl,
      '/uploads/updated-avatar.png'
    )
    assert.isTrue(commentsPage.props.selectedComments.comments[0].canDelete)
    const invalidCommentsPostResponse = await fetch(`${base}/feed?commentsPost=invalid`, {
      headers,
    })
    assert.equal(invalidCommentsPostResponse.status, 400)
    const missingCommentsPostResponse = await fetch(`${base}/feed?commentsPost=999999`, { headers })
    assert.equal(missingCommentsPostResponse.status, 404)
    const cursor = first.props.feed.nextCursor
    assert.exists(cursor)
    const params = new URLSearchParams({
      cursorTime: cursor.createdAt,
      cursorId: String(cursor.id),
    })
    const next = await fetch(`${base}/feed?${params}`, { headers })
    assert.equal(next.status, 200)
    const second = (await next.json()) as {
      props: { feed: { posts: { id: number }[]; nextCursor: null } }
    }
    assert.lengthOf(second.props.feed.posts, 1)
    assert.isNull(second.props.feed.nextCursor)
    const invalid = await fetch(`${base}/feed?cursorTime=invalid&cursorId=1`, { headers })
    assert.equal(invalid.status, 400)
    const incomplete = await fetch(`${base}/feed?cursorId=1`, { headers })
    assert.equal(incomplete.status, 400)
  })
})
