import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import { Heart, MessageCircleMore } from 'lucide-react'

export default function Home() {
  const { user } = usePage().props

  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-copy">
        <h1 id="landing-title">A little space for your big moments.</h1>
        <p>Share the photos you love and keep up with the people who make your days brighter.</p>
        {user ? (
          <Link route="feed.index" className="landing-action">
            Explore your feed
          </Link>
        ) : (
          <Link route="new_account.create" className="landing-action">
            Create an account
          </Link>
        )}
      </div>
      <div className="landing-visual">
        <div className="landing-photo-backdrop" />
        <img src="/images/landing-moment.png" alt="A person smiling while holding their phone" />
        <div className="landing-bubble landing-bubble-heart" aria-hidden="true">
          <Heart fill="currentColor" />
        </div>
        <div className="landing-bubble landing-bubble-comment" aria-hidden="true">
          <MessageCircleMore />
        </div>
      </div>
    </section>
  )
}
