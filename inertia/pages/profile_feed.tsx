import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import PostCard, { type FeedPost } from '@/features/posts/post_card'
import CommentsView from '@/features/posts/comments_view'
import type { SelectedComments } from '@/pages/feed'

type Cursor = { createdAt: string; id: number }
type Post = FeedPost
type Feed = { posts: Post[]; newerCursor: Cursor | null; olderCursor: Cursor | null }
type Direction = 'newer' | 'older'

export default function ProfileFeed({
  username,
  selectedId,
  feed,
}: {
  username: string
  selectedId: number
  feed: Feed
  page?: { posts: Post[]; nextCursor: Cursor | null } | null
  selectedComments?: SelectedComments | null
}) {
  const [posts, setPosts] = useState(feed.posts)
  const [cursors, setCursors] = useState({ newer: feed.newerCursor, older: feed.olderCursor })
  const [loading, setLoading] = useState<Direction | null>(null)
  const [error, setError] = useState<Direction | null>(null)
  const pending = useRef(false)
  const deletedIds = useRef(new Set<number>())
  const top = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLDivElement>(null)
  const restore = useRef<{ element: HTMLElement; top: number } | null>(null)
  const [selectedPost, setSelectedPost] = useState<number | null>(null)
  const selectedCommentsRef = useRef<number | null>(null)
  const [comments, setComments] = useState<SelectedComments | null>(null)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState(false)

  function openComments(id: number) {
    selectedCommentsRef.current = id
    setSelectedPost(id)
    setComments(null)
    setCommentsLoading(true)
    setCommentsError(false)
    router.get(
      window.location.pathname,
      { commentsPost: id },
      {
        only: ['selectedComments'],
        preserveState: true,
        preserveScroll: true,
        preserveUrl: true,
        async: true,
        onSuccess: (page) => {
          if (selectedCommentsRef.current !== id) return
          const result = page.props.selectedComments as SelectedComments
          setComments(result)
          setPosts((current) =>
            current.map((post) =>
              post.id === id ? { ...post, commentsCount: result.comments.length } : post
            )
          )
        },
        onError: () => {
          if (selectedCommentsRef.current === id) setCommentsError(true)
        },
        onHttpException: () => {
          if (selectedCommentsRef.current === id) setCommentsError(true)
          return false
        },
        onNetworkError: () => {
          if (selectedCommentsRef.current === id) setCommentsError(true)
          return false
        },
        onFinish: () => {
          if (selectedCommentsRef.current === id) setCommentsLoading(false)
        },
      }
    )
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => selected.current?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [])

  useLayoutEffect(() => {
    if (restore.current) {
      const { element, top: previousTop } = restore.current
      window.scrollBy(0, element.getBoundingClientRect().top - previousTop)
      restore.current = null
    }
  }, [posts])

  const load = useCallback(
    (direction: Direction) => {
      const cursor = cursors[direction]
      if (!cursor || pending.current) return
      pending.current = true
      setLoading(direction)
      setError(null)
      router.get(
        window.location.pathname,
        {
          direction,
          cursorTime: cursor.createdAt,
          cursorId: cursor.id,
        },
        {
          only: ['page'],
          preserveState: true,
          preserveScroll: true,
          preserveUrl: true,
          onSuccess: (page) => {
            const result = page.props.page as { posts: Post[]; nextCursor: Cursor | null }
            if (direction === 'newer') {
              const element = document.querySelector<HTMLElement>('[data-profile-post]')
              if (element) restore.current = { element, top: element.getBoundingClientRect().top }
            }
            setPosts((current) => {
              const ids = new Set(current.map((post) => post.id))
              const fresh = result.posts.filter(
                (post) => !ids.has(post.id) && !deletedIds.current.has(post.id)
              )
              return direction === 'newer' ? [...fresh, ...current] : [...current, ...fresh]
            })
            setCursors((current) => ({ ...current, [direction]: result.nextCursor }))
          },
          onError: () => setError(direction),
          onHttpException: () => {
            setError(direction)
            return false
          },
          onNetworkError: () => {
            setError(direction)
            return false
          },
          onFinish: () => {
            pending.current = false
            setLoading(null)
          },
        }
      )
    },
    [cursors]
  )

  useEffect(() => {
    if (loading || error) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) load(entry.target === top.current ? 'newer' : 'older')
        }
      },
      { rootMargin: '200px' }
    )
    if (cursors.newer && top.current) observer.observe(top.current)
    if (cursors.older && bottom.current) observer.observe(bottom.current)
    return () => observer.disconnect()
  }, [cursors, error, loading, load])

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8">
      <Link
        route="users.show"
        routeParams={{ username }}
        className={buttonVariants({ variant: 'outline' })}
      >
        <ArrowLeft aria-hidden="true" />
        Back to profile
      </Link>
      <h1 className="my-6 text-2xl font-semibold">@{username}&apos;s posts</h1>
      <div ref={top} aria-hidden="true" />
      {loading === 'newer' && <p role="status">Loading newer posts…</p>}
      {error === 'newer' && (
        <Button onClick={() => load('newer')}>Retry loading newer posts</Button>
      )}
      <div className="space-y-6">
        {posts.map((post) => (
          <div key={post.id} data-profile-post ref={post.id === selectedId ? selected : undefined}>
            <PostCard
              post={post}
              onCaptionChanged={(caption) =>
                setPosts((current) =>
                  current.map((item) => (item.id === post.id ? { ...item, caption } : item))
                )
              }
              onDeleted={() => {
                deletedIds.current.add(post.id)
                setPosts((current) => current.filter((item) => item.id !== post.id))
              }}
              onOpenComments={() => openComments(post.id)}
              returnTo={`/users/${username}/posts/${selectedId}`}
              onLikeChange={(updated) =>
                setPosts((current) =>
                  current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
                )
              }
            />
            {selectedPost === post.id && (
              <CommentsView
                postId={post.id}
                data={comments}
                loading={commentsLoading}
                error={commentsError}
                onRetry={() => openComments(post.id)}
                onClose={() => {
                  selectedCommentsRef.current = null
                  setSelectedPost(null)
                }}
                returnTo={`/users/${username}/posts/${selectedId}`}
                onChanged={(delta) => {
                  setPosts((current) =>
                    current.map((item) =>
                      item.id === post.id
                        ? { ...item, commentsCount: Math.max(0, item.commentsCount + delta) }
                        : item
                    )
                  )
                  if (selectedCommentsRef.current === post.id) openComments(post.id)
                }}
              />
            )}
          </div>
        ))}
      </div>
      <div ref={bottom} aria-hidden="true" />
      {loading === 'older' && <p role="status">Loading older posts…</p>}
      {error === 'older' && (
        <Button onClick={() => load('older')}>Retry loading older posts</Button>
      )}
    </section>
  )
}
