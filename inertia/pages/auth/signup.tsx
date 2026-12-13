import { Form, Link } from '@adonisjs/inertia/react'

export default function Signup() {
  return (
    <div className="login-panel">
      <div>
        <h1>Join MiniGram.</h1>
        <p>
          Create an account to share your moments. All fields are required unless marked optional.
        </p>
      </div>

      <div>
        <Form route="new_account.store">
          {({ errors }) => (
            <>
              <div>
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  name="username"
                  id="username"
                  autoComplete="username"
                  data-invalid={errors.username ? 'true' : undefined}
                  aria-invalid={!!errors.username}
                  aria-describedby={errors.username ? 'signup-username-error' : undefined}
                />
                {errors.username && (
                  <div id="signup-username-error" role="alert">
                    {errors.username}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="fullName">Full name (optional)</label>
                <input
                  type="text"
                  name="fullName"
                  id="fullName"
                  data-invalid={errors.fullName ? 'true' : undefined}
                  aria-invalid={!!errors.fullName}
                  aria-describedby={errors.fullName ? 'signup-full-name-error' : undefined}
                />
                {errors.fullName && (
                  <div id="signup-full-name-error" role="alert">
                    {errors.fullName}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="email"
                  data-invalid={errors.email ? 'true' : undefined}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'signup-email-error' : undefined}
                />
                {errors.email && (
                  <div id="signup-email-error" role="alert">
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
                  autoComplete="new-password"
                  data-invalid={errors.password ? 'true' : undefined}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'signup-password-error' : undefined}
                />
                {errors.password && (
                  <div id="signup-password-error" role="alert">
                    {errors.password}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="passwordConfirmation">Confirm password</label>
                <input
                  type="password"
                  name="passwordConfirmation"
                  id="passwordConfirmation"
                  autoComplete="new-password"
                  data-invalid={errors.passwordConfirmation ? 'true' : undefined}
                  aria-invalid={!!errors.passwordConfirmation}
                  aria-describedby={
                    errors.passwordConfirmation ? 'signup-confirmation-error' : undefined
                  }
                />
                {errors.passwordConfirmation && (
                  <div id="signup-confirmation-error" role="alert">
                    {errors.passwordConfirmation}
                  </div>
                )}
              </div>

              <div>
                <button type="submit" className="button">
                  Sign up
                </button>
              </div>
            </>
          )}
        </Form>
      </div>
      <p className="login-switch">
        Already have an account? <Link route="session.create">Log in</Link>
      </p>
    </div>
  )
}
