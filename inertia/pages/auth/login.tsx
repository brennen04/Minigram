import { Form, Link } from '@adonisjs/inertia/react'

export default function Login() {
  return (
    <div className="login-panel">
      <div>
        <h1>Welcome back.</h1>
        <p>Log in to see what everyone’s been sharing.</p>
      </div>

      <div>
        <Form route="session.store">
          {({ errors }) => (
            <>
              <div>
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="username"
                  data-invalid={errors.email ? 'true' : undefined}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                />
                {errors.email && (
                  <div id="login-email-error" role="alert">
                    {errors.email}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  autoComplete="current-password"
                  data-invalid={errors.password ? 'true' : undefined}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                {errors.password && (
                  <div id="login-password-error" role="alert">
                    {errors.password}
                  </div>
                )}
              </div>

              <div>
                <button type="submit" className="button">
                  Log in
                </button>
              </div>
            </>
          )}
        </Form>
      </div>
      <p className="login-switch">
        New to MiniGram? <Link route="new_account.create">Sign up</Link>
      </p>
    </div>
  )
}
