import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'

export default function Home() {
  const { user } = usePage().props

  return (
    <section className="intro">
      <p className="intro-label">Welcome to MiniGram</p>
      <h1>A little space for the moments worth sharing.</h1>
      <p className="intro-copy">
        MiniGram is a small photo-sharing app in the making. We’re building a place to share
        everyday moments and stay connected with people you care about.
      </p>
      {!user && (
        <div className="intro-actions">
          <Link route="new_account.create" className="intro-primary">
            Create an account
          </Link>
          <Link route="session.create" className="intro-secondary">
            Log in
          </Link>
        </div>
      )}
      <p className="intro-note">Visit the feed to see shared photos. Posting is coming soon.</p>
    </section>
  )
}
