import { type Data } from '@generated/data'
import { toast, Toaster } from 'sonner'
import { usePage } from '@inertiajs/react'
import { type ReactElement, useEffect } from 'react'
import { Form, Link } from '@adonisjs/inertia/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export default function Layout({ children }: { children: ReactElement<Data.SharedProps> }) {
  const { url, flash, component } = usePage()
  const landing = component === 'home'
  const login = component === 'auth/login'
  useEffect(() => {
    toast.dismiss()
  }, [url])

  useEffect(() => {
    if (flash.error) {
      toast.error(flash.error)
    }
    if (flash.success) {
      toast.success(flash.success)
    }
  })

  return (
    <>
      <header className="landing-header">
        <div>
          <div>
            <Link route="home" className="inline-flex items-center gap-2">
              <img src="/minigram-logo.png" alt="" className="size-9 shrink-0" />
              <span className="brand">MiniGram</span>
            </Link>
          </div>
          <div>
            <nav>
              {children.props.user ? (
                <>
                  <Link route="feed.index" className="header-feed">
                    Feed
                  </Link>
                  <Link
                    route="users.show"
                    routeParams={{ username: children.props.user.username }}
                    aria-label="View your profile"
                  >
                    <Avatar aria-hidden="true">
                      {children.props.user.avatarUrl && (
                        <AvatarImage src={children.props.user.avatarUrl} alt="" />
                      )}
                      <AvatarFallback>
                        {children.props.user.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <Form route="session.destroy">
                    <button type="submit"> Logout </button>
                  </Form>
                </>
              ) : (
                <>
                  <Link route="session.create">Login</Link>
                  <Link route="new_account.create" className="landing-nav-signup">
                    Sign up
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>
      <main
        className={
          landing ? 'landing-main' : login || component === 'auth/signup' ? 'login-main' : undefined
        }
      >
        {children}
      </main>
      <Toaster position="top-center" />
    </>
  )
}
