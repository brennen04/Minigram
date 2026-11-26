import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import server from '@adonisjs/core/services/server'
import User from '#models/user'

test.group('Login route', (group) => {
  group.each.setup(async () => {
    await db.beginGlobalTransaction()
    await User.create({
      username: 'login_user',
      email: 'login@example.com',
      password: 'password123',
    })
    return () => db.rollbackGlobalTransaction()
  })

  function url(path: string) {
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') throw new Error('Test server is not listening')
    return `http://127.0.0.1:${address.port}${path}`
  }

  async function login(email: string, password: string) {
    const page = await fetch(url('/login'), {
      headers: { 'X-Inertia': 'true', 'Accept': 'text/html' },
      redirect: 'manual',
    })
    const cookies = page.headers.getSetCookie().map((cookie) => cookie.split(';')[0])
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Login page did not set a CSRF cookie')

    const response = await fetch(url('/login'), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length)),
      },
      body: JSON.stringify({ email, password }),
    })
    return { response, cookies }
  }

  test('valid credentials create an authenticated session', async ({ assert }) => {
    const { response } = await login('login@example.com', 'password123')
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), '/')
    const cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    const page = await fetch(url('/login'), { headers: { Cookie: cookie }, redirect: 'manual' })
    assert.equal(page.status, 302)
    assert.equal(page.headers.get('location'), '/')
  })

  test('wrong password does not authenticate', async ({ assert }) => {
    const { response, cookies } = await login('login@example.com', 'wrong-password')
    assert.equal(response.status, 400)
    const responseCookies = response.headers.getSetCookie().map((value) => value.split(';')[0])
    const page = await fetch(url('/login'), {
      headers: { Cookie: [...cookies, ...responseCookies].join('; ') },
      redirect: 'manual',
    })
    assert.equal(page.status, 200)
  })

  test('an incorrect password returns an error to the Inertia page', async ({ assert }) => {
    const page = await fetch(url('/login'))
    const jar = new Map<string, string>()
    for (const cookie of page.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const xsrf = jar.get('XSRF-TOKEN')
    if (!xsrf) throw new Error('Login page did not set a CSRF cookie')
    const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
    const response = await fetch(url('/login'), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/html',
        'Referer': url('/login'),
        'X-Inertia': 'true',
        'Cookie': cookieHeader(),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf),
      },
      body: JSON.stringify({ email: 'login@example.com', password: 'wrong-password' }),
    })
    assert.equal(response.status, 302)
    for (const cookie of response.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const nextPage = await fetch(url('/login'), { headers: { Cookie: cookieHeader() } })
    const html = await nextPage.text()
    const pageData = html.match(
      /<script data-page="app" type="application\/json">(.*?)<\/script>/s
    )?.[1]
    assert.exists(pageData)
    const inertiaPage = JSON.parse(pageData!)
    assert.isString(
      inertiaPage.flash?.error ??
        inertiaPage.props.errors?.password ??
        inertiaPage.props.errors?.email
    )
  })

  test('the authenticated session survives a page refresh', async ({ assert }) => {
    const { response } = await login('login@example.com', 'password123')
    assert.equal(response.status, 302)
    const cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    const refresh = await fetch(url('/'), { headers: { Cookie: cookie }, redirect: 'manual' })
    assert.equal(refresh.status, 200)
    const loginPage = await fetch(url('/login'), {
      headers: { Cookie: cookie },
      redirect: 'manual',
    })
    assert.equal(loginPage.status, 302)
    assert.equal(loginPage.headers.get('location'), '/')
  })

  test('a guest cannot access the protected logout action', async ({ assert }) => {
    const page = await fetch(url('/login'), {
      headers: { 'X-Inertia': 'true', 'Accept': 'text/html' },
    })
    const cookies = page.headers.getSetCookie().map((value) => value.split(';')[0])
    const xsrf = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    if (!xsrf) throw new Error('Login page did not set a CSRF cookie')
    const response = await fetch(url('/logout'), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Cookie': cookies.join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length)),
      },
    })
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), '/login')
  })

  test('logout ends the browser session', async ({ assert }) => {
    const { response: loginResponse, cookies } = await login('login@example.com', 'password123')
    assert.equal(loginResponse.status, 302)
    const jar = new Map<string, string>()
    for (const cookie of [...cookies, ...loginResponse.headers.getSetCookie()]) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
    const xsrf = jar.get('XSRF-TOKEN')
    if (!xsrf) throw new Error('Authenticated session did not have a CSRF cookie')

    const logout = await fetch(url('/logout'), {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Cookie': cookieHeader(), 'X-XSRF-TOKEN': decodeURIComponent(xsrf) },
    })
    assert.equal(logout.status, 302)
    assert.equal(logout.headers.get('location'), '/login')
    for (const cookie of logout.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';')[0].split('=')
      jar.set(name, value.join('='))
    }
    const page = await fetch(url('/login'), {
      headers: { Cookie: cookieHeader() },
      redirect: 'manual',
    })
    assert.equal(page.status, 200)
  })
})
