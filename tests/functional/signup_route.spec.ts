import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Signup route', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    return () => db.rollbackGlobalTransaction()
  })

  function url(path: string) {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    return `http://127.0.0.1:${address.port}${path}`
  }

  async function signup(username: string, email = 'signup@example.com') {
    const page = await fetch(url('/signup'), {
      headers: { 'X-Inertia': 'true', 'Accept': 'text/html' },
      redirect: 'manual',
    })
    const cookies = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Signup page did not set a CSRF cookie')

    return fetch(url('/signup'), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length)),
      },
      body: JSON.stringify({
        username,
        fullName: null,
        email,
        password: 'password123',
        passwordConfirmation: 'password123',
      }),
    })
  }

  test('creates a user and authenticates the session', async ({ assert }) => {
    const response = await signup('New_User')
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), '/')
    const user = await User.findByOrFail('email', 'signup@example.com')
    assert.equal(user.username, 'new_user')
    const cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    const restricted = await fetch(url('/signup'), {
      headers: { Cookie: cookie },
      redirect: 'manual',
    })
    assert.equal(restricted.status, 302)
    assert.equal(restricted.headers.get('location'), '/')
  })

  test('rejects an invalid username without creating a user', async ({ assert }) => {
    const response = await signup('bad-name')
    assert.equal(response.status, 422)
    assert.isNull(await User.findBy('email', 'signup@example.com'))
  })

  test('rejects a duplicate username without creating a user', async ({ assert }) => {
    await User.create({
      username: 'existing',
      email: 'existing@example.com',
      password: 'password123',
    })
    const response = await signup('EXISTING')
    assert.equal(response.status, 422)
    assert.isNull(await User.findBy('email', 'signup@example.com'))
  })

  test('rejects a duplicate email without creating a user', async ({ assert }) => {
    await User.create({
      username: 'existing',
      email: 'signup@example.com',
      password: 'password123',
    })
    const response = await signup('another_user')
    assert.equal(response.status, 422)
    assert.isNull(await User.findBy('username', 'another_user'))
  })

  test('returns a username error to the Inertia page', async ({ assert }) => {
    const page = await fetch(url('/signup'))
    const jar = new Map<string, string>()
    for (const cookie of page.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const xsrf = jar.get('XSRF-TOKEN')
    if (!xsrf) throw new Error('Signup page did not set a CSRF cookie')
    const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
    const response = await fetch(url('/signup'), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/html',
        'Referer': url('/signup'),
        'X-Inertia': 'true',
        'Cookie': cookieHeader(),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf),
      },
      body: JSON.stringify({
        username: 'bad-name',
        email: 'signup@example.com',
        password: 'password123',
        passwordConfirmation: 'password123',
      }),
    })
    assert.equal(response.status, 302)
    for (const cookie of response.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const nextPage = await fetch(url('/signup'), { headers: { Cookie: cookieHeader() } })
    const html = await nextPage.text()
    const pageData = html.match(
      /<script data-page="app" type="application\/json">(.*?)<\/script>/s
    )?.[1]
    assert.exists(pageData)
    const props = JSON.parse(pageData!).props
    assert.isString(props.errors.username)
    assert.isNotEmpty(props.errors.username)
  })
})
