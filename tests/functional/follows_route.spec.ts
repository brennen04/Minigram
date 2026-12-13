import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Follow actions', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  test('requires authentication, prevents self-follow, and safely retries actions', async ({
    assert,
  }) => {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    const base = `http://127.0.0.1:${address.port}`
    const follower = await User.create({
      username: 'action_follower',
      email: 'action-follower@example.com',
      password: 'password123',
    })
    const target = await User.create({
      username: 'action_target',
      email: 'action-target@example.com',
      password: 'password123',
    })
    const other = await User.create({
      username: 'action_other',
      email: 'action-other@example.com',
      password: 'password123',
    })
    await db
      .table('follows')
      .insert({ follower_id: other.id, following_id: target.id, created_at: new Date() })
    const page = await fetch(`${base}/login`)
    const initial = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = initial.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Missing CSRF token')
    const token = decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length))
    for (const method of ['POST', 'DELETE']) {
      const guest = await fetch(`${base}/users/${target.id}/follow`, {
        method,
        redirect: 'manual',
        headers: { 'Cookie': initial.join('; '), 'X-XSRF-TOKEN': token },
      })
      assert.equal(guest.status, 302)
      assert.include(guest.headers.get('location') || '', '/login')
    }
    const login = await fetch(`${base}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': initial.join('; '),
        'X-XSRF-TOKEN': token,
      },
      body: JSON.stringify({ email: follower.email, password: 'password123' }),
    })
    assert.equal(login.status, 302)
    const updated = login.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const cookies = [
      ...initial.filter(
        (item) => !updated.some((next) => next.split('=')[0] === item.split('=')[0])
      ),
      ...updated,
    ]
    const currentToken = cookies.find((item) => item.startsWith('XSRF-TOKEN='))!
    const headers = {
      'Cookie': cookies.join('; '),
      'X-XSRF-TOKEN': decodeURIComponent(currentToken.slice('XSRF-TOKEN='.length)),
    }
    const action = (method: string, id: number) =>
      fetch(`${base}/users/${id}/follow`, { method, headers, redirect: 'manual' })

    assert.equal((await action('POST', follower.id)).status, 400)
    assert.equal((await action('POST', 999999)).status, 404)
    assert.equal((await action('DELETE', 999999)).status, 404)
    const followed = await action('POST', target.id)
    assert.equal(followed.status, 302)
    assert.include(followed.headers.get('location') || '', `/users/${target.username}`)
    assert.equal((await action('POST', target.id)).status, 302)
    assert.lengthOf(
      await db.from('follows').where('follower_id', follower.id).where('following_id', target.id),
      1
    )
    assert.equal((await action('DELETE', target.id)).status, 302)
    assert.equal((await action('DELETE', target.id)).status, 302)
    assert.lengthOf(await db.from('follows').where('follower_id', follower.id), 0)
    assert.lengthOf(
      await db.from('follows').where('follower_id', other.id).where('following_id', target.id),
      1
    )
  })
})
