import { useRef, useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type Kind = 'followers' | 'following'
type Person = { id: number; username: string; avatarUrl: string | null }
type ListPage = { users: Person[]; nextCursor: number | null }

export default function FollowListDialog({
  username,
  followersCount,
  followingCount,
}: {
  username: string
  followersCount: number
  followingCount: number
}) {
  const [kind, setKind] = useState<Kind | null>(null)
  const [users, setUsers] = useState<Person[]>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retryCursor, setRetryCursor] = useState<number | null>(null)
  const requestId = useRef(0)
  const busy = useRef(false)

  function load(list: Kind, after: number | null = null) {
    const id = ++requestId.current
    busy.current = true
    setLoading(true)
    setFailed(false)
    setRetryCursor(after)
    router.get(
      `/users/${username}`,
      { followList: list, ...(after === null ? {} : { afterId: after }) },
      {
        only: ['followList'],
        preserveState: true,
        preserveScroll: true,
        preserveUrl: true,
        async: true,
        onSuccess: (page) => {
          if (id !== requestId.current) return
          const result = page.props.followList as ListPage
          setUsers((current) => {
            if (after === null) return result.users
            const ids = new Set(current.map((person) => person.id))
            return [...current, ...result.users.filter((person) => !ids.has(person.id))]
          })
          setCursor(result.nextCursor)
        },
        onError: () => {
          if (id === requestId.current) setFailed(true)
        },
        onHttpException: () => {
          if (id === requestId.current) setFailed(true)
          return false
        },
        onNetworkError: () => {
          if (id === requestId.current) setFailed(true)
          return false
        },
        onFinish: () => {
          if (id === requestId.current) {
            busy.current = false
            setLoading(false)
          }
        },
      }
    )
  }

  function open(list: Kind) {
    setKind(list)
    setUsers([])
    setCursor(null)
    load(list)
  }

  function close() {
    requestId.current++
    busy.current = false
    setKind(null)
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-x-5 text-sm">
        <button
          type="button"
          className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          onClick={() => open('followers')}
        >
          <strong>{followersCount}</strong> followers
        </button>
        <button
          type="button"
          className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          onClick={() => open('following')}
        >
          <strong>{followingCount}</strong> following
        </button>
      </div>
      <Dialog
        open={kind !== null}
        onOpenChange={(openState) => {
          if (!openState) close()
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{kind === 'followers' ? 'Followers' : 'Following'}</DialogTitle>
            <DialogDescription>
              {kind === 'followers'
                ? `People following @${username}.`
                : `People @${username} follows.`}
            </DialogDescription>
          </DialogHeader>
          {users.length > 0 && (
            <ul className="space-y-3">
              {users.map((person) => (
                <li key={person.id}>
                  <Link
                    route="users.show"
                    routeParams={{ username: person.username }}
                    onClick={close}
                    className="flex items-center gap-3 rounded-md p-1 hover:bg-muted focus-visible:outline-2"
                  >
                    <Avatar aria-hidden="true">
                      {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt="" />}
                      <AvatarFallback>{person.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="break-all font-medium">@{person.username}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {loading && <p role="status">Loading people…</p>}
          {!loading && !failed && users.length === 0 && (
            <p>{kind === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p>
          )}
          {failed && (
            <div role="alert">
              <p>Could not load people.</p>
              <Button variant="outline" onClick={() => kind && load(kind, retryCursor)}>
                Try again
              </Button>
            </div>
          )}
          {!loading && !failed && cursor !== null && (
            <Button
              variant="outline"
              onClick={() => {
                if (kind && !busy.current) load(kind, cursor)
              }}
            >
              Load more
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
