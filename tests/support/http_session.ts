import server from '@adonisjs/core/services/server'

export async function loginTestUser(email: string, password: string) {
  const address = server.getNodeServer()?.address()
  if (!address || typeof address === 'string') throw new Error('Test server is not listening')
  const baseUrl = `http://127.0.0.1:${address.port}`
  const cookies = new Map<string, string>()
  const storeCookies = (response: Response) => {
    for (const header of response.headers.getSetCookie()) {
      const cookie = header.split(';')[0]
      cookies.set(cookie.slice(0, cookie.indexOf('=')), cookie)
    }
  }
  const headers = () => {
    const xsrf = cookies.get('XSRF-TOKEN')
    if (!xsrf) throw new Error('Missing CSRF token')
    return {
      'Accept': 'application/json',
      'Cookie': [...cookies.values()].join('; '),
      'X-XSRF-TOKEN': decodeURIComponent(xsrf.slice('XSRF-TOKEN='.length)),
    }
  }
  storeCookies(await fetch(`${baseUrl}/login`))
  const login = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    redirect: 'manual',
    body: JSON.stringify({ email, password }),
  })
  if (login.status !== 302 || login.headers.get('location') !== '/') {
    throw new Error(`Test login failed with status ${login.status}`)
  }
  storeCookies(login)
  return { baseUrl, headers: headers() }
}
