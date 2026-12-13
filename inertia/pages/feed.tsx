import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import CreatePostDialog from '@/features/posts/create_post_dialog'
import LikeButton from '@/features/posts/like_button'
import { MessageCircle } from 'lucide-react'
import CommentsView from '@/features/posts/comments_view'
import PostActions from '@/features/posts/post_actions'

type FeedPost = {
  id: number
  imageUrl: string
  caption: string | null
  author: { username: string; avatarUrl: string | null }
  likesCount: number
  commentsCount: number
  isLikedByCurrentUser: boolean
  canDelete: boolean
}
type FeedData = { posts: FeedPost[]; nextCursor: { createdAt: string; id: number } | null }

export type SelectedComments = {
  postId: number
  comments: {
    id: number
    content: string
    createdAt: string | null
    username: string
    canDelete: boolean
  }[]
}

export default function Feed({
  feed,
}: {
  feed: FeedData
  selectedComments: SelectedComments | null
}) {
  const [posts, setPosts] = useState(feed.posts)
  const [cursor, setCursor] = useState(feed.nextCursor)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const pending = useRef(false)
  const sentinel = useRef<HTMLDivElement>(null)
  const deletedIds = useRef(new Set<number>())
  const [selectedPost, setSelectedPost] = useState<number | null>(null)
  const selectedRef = useRef<number | null>(null)
  const [comments, setComments] = useState<SelectedComments | null>(null)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState(false)

  function openComments(id: number) {
    selectedRef.current = id
    setSelectedPost(id)
    setComments(null)
    setCommentsLoading(true)
    setCommentsError(false)
    router.get(
      '/feed',
      { commentsPost: id },
      {
        only: ['selectedComments'],
        preserveState: true,
        preserveScroll: true,
        preserveUrl: true,
        async: true,
        onSuccess: (page) => {
          if (selectedRef.current === id) {
            const selected = page.props.selectedComments as SelectedComments
            setComments(selected)
            setPosts((current) =>
              current.map((item) =>
                item.id === id ? { ...item, commentsCount: selected.comments.length } : item
              )
            )
          }
        },
        onError: () => {
          if (selectedRef.current === id) setCommentsError(true)
        },
        onHttpException: () => {
          if (selectedRef.current === id) setCommentsError(true)
          return false
        },
        onNetworkError: () => {
          if (selectedRef.current === id) setCommentsError(true)
          return false
        },
        onFinish: () => {
          if (selectedRef.current === id) setCommentsLoading(false)
        },
      }
    )
  }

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
            return [
              ...current,
              ...next.posts.filter((post) => !ids.has(post.id) && !deletedIds.current.has(post.id)),
            ]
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
      <div className="mb-8">
        <div className="flex items-center justify-between gap-4">
          <h1 id="feed-title" className="text-3xl font-semibold tracking-tight">
            Your feed
          </h1>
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
        <p className="mt-2 text-sm text-muted-foreground">Moments shared by the community.</p>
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
            <div key={post.id}>
              <Card className="min-w-0 gap-0 py-0">
                <CardHeader className="flex flex-row items-center gap-3 py-4">
                  <Link
                    route="users.show"
                    routeParams={{ username: post.author.username }}
                    aria-label={`View ${post.author.username}'s profile`}
                  >
                    <Avatar aria-hidden="true">
                      {post.author.avatarUrl && <AvatarImage src={post.author.avatarUrl} alt="" />}
                      <AvatarFallback>
                        {post.author.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <Link
                    route="users.show"
                    routeParams={{ username: post.author.username }}
                    className="font-semibold hover:underline"
                  >
                    @{post.author.username}
                  </Link>
                  {post.canDelete && (
                    <div className="ml-auto">
                      <PostActions
                        postId={post.id}
                        onDeleted={() => {
                          deletedIds.current.add(post.id)
                          setPosts((current) => current.filter((item) => item.id !== post.id))
                        }}
                      />
                    </div>
                  )}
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
                    <Button
                      variant="ghost"
                      className="mt-3 gap-2 text-sm font-normal"
                      onClick={() => openComments(post.id)}
                      aria-label={`View ${post.commentsCount} comments`}
                    >
                      <MessageCircle aria-hidden="true" className="size-4" />
                      {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
                    </Button>
                  </div>
                  {post.caption && (
                    <p className="pt-4 whitespace-pre-wrap break-words">{post.caption}</p>
                  )}
                </CardContent>
              </Card>
              {selectedPost === post.id && (
                <CommentsView
                  postId={post.id}
                  data={comments}
                  loading={commentsLoading}
                  error={commentsError}
                  onRetry={() => openComments(post.id)}
                  onChanged={(delta) => {
                    setPosts((current) =>
                      current.map((item) =>
                        item.id === post.id
                          ? { ...item, commentsCount: Math.max(0, item.commentsCount + delta) }
                          : item
                      )
                    )
                    if (selectedRef.current === post.id) openComments(post.id)
                  }}
                  onClose={() => {
                    selectedRef.current = null
                    setSelectedPost(null)
                  }}
                />
              )}
            </div>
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
