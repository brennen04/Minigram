import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { router } from '@inertiajs/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import CreatePostDialog from '@/features/posts/create_post_dialog'
import LikeButton from '@/features/posts/like_button'
import { MessageCircle } from 'lucide-react'

type FeedPost = {
  id: number
  imageUrl: string
  caption: string | null
  author: { username: string }
  likesCount: number
  commentsCount: number
  isLikedByCurrentUser: boolean
}
type FeedData = { posts: FeedPost[]; nextCursor: { createdAt: string; id: number } | null }

export default function Feed({ feed }: { feed: FeedData }) {
  const [posts, setPosts] = useState(feed.posts)
  const [cursor, setCursor] = useState(feed.nextCursor)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const pending = useRef(false)
  const sentinel = useRef<HTMLDivElement>(null)

  const loadMore = useCallback(() => {
    if (!cursor || pending.current) return
    pending.current = true
    setLoading(true)
    setFailed(false)
    router.get(
      '/feed',
      { cursorTime: cursor.createdAt, cursorId: cursor.id },
      {
        only: ['feed'],
        preserveState: true,
        preserveScroll: true,
        preserveUrl: true,
        onSuccess: (page) => {
          const next = page.props.feed as FeedData
          setPosts((current) => {
            const ids = new Set(current.map((post) => post.id))
            return [...current, ...next.posts.filter((post) => !ids.has(post.id))]
          })
          setCursor(next.nextCursor)
        },
        onError: () => setFailed(true),
        onHttpException: () => {
          setFailed(true)
          return false
        },
        onNetworkError: () => {
          setFailed(true)
          return false
        },
        onFinish: () => {
          pending.current = false
          setLoading(false)
        },
      }
    )
  }, [cursor])

  useEffect(() => {
    if (!cursor || failed || loading || !sentinel.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore()
      },
      { rootMargin: '400px' }
    )
    observer.observe(sentinel.current)
    return () => observer.disconnect()
  }, [cursor, failed, loading, loadMore])

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12" aria-labelledby="feed-title">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 id="feed-title" className="mt-1 text-3xl font-semibold tracking-tight">
            Your feed
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Moments shared by the community.</p>
        </div>
        <CreatePostDialog
          onCreated={() => {
            router.reload({
              only: ['feed'],
              onSuccess: (page) => {
                const fresh = page.props.feed as FeedData
                setPosts(fresh.posts)
                setCursor(fresh.nextCursor)
                setFailed(false)
              },
            })
          }}
        />
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <h2 className="text-lg font-semibold">No posts yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Photos shared by the community will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <Card key={post.id} className="gap-0 py-0">
              <CardHeader className="flex flex-row items-center gap-3 py-4">
                <Avatar aria-hidden="true">
                  <AvatarFallback>{post.author.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="font-semibold">@{post.author.username}</span>
              </CardHeader>
              <CardContent className="pb-4">
                <img
                  src={post.imageUrl}
                  alt={`Photo shared by ${post.author.username}`}
                  loading="lazy"
                  className="h-auto w-full rounded-lg object-contain"
                />
                <div className="flex items-center gap-4">
                  <LikeButton
                    post={post}
                    onChange={(updated) =>
                      setPosts((current) =>
                        current.map((item) =>
                          item.id === updated.id
                            ? {
                                ...item,
                                likesCount: updated.likesCount,
                                isLikedByCurrentUser: updated.isLikedByCurrentUser,
                              }
                            : item
                        )
                      )
                    }
                  />
                  <span className="flex items-center gap-2 pt-3 text-sm">
                    <MessageCircle aria-hidden="true" className="size-4" />
                    {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
                  </span>
                </div>
                {post.caption && (
                  <p className="pt-4 whitespace-pre-wrap break-words">{post.caption}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {cursor && <div ref={sentinel} className="h-1" aria-hidden="true" />}
      {loading && (
        <p className="mt-6 text-center text-sm text-muted-foreground" role="status">
          Loading more posts…
        </p>
      )}
      {failed && (
        <div className="mt-6 text-center" role="alert">
          <p>Could not load more posts.</p>
          <Button variant="outline" onClick={loadMore}>
            Try again
          </Button>
        </div>
      )}
      {!cursor && posts.length > 0 && (
        <p className="mt-6 text-center text-sm text-muted-foreground">You’re all caught up.</p>
      )}
    </section>
  )
}
