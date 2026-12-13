import { useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { urlFor } from '~/client'

type LikeState = { id: number; likesCount: number; isLikedByCurrentUser: boolean }

export default function LikeButton({
  post,
  onChange,
  returnTo,
}: {
  post: LikeState
  onChange: (state: LikeState) => void
  returnTo?: string
}) {
  const [pending, setPending] = useState(false)
  const busy = useRef(false)

  function toggle() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    const liked = post.isLikedByCurrentUser
    const reportError = () => toast.error('Could not update your like. Please try again.')
    router.visit(urlFor(liked ? 'likes.destroy' : 'likes.store', { id: post.id }), {
      method: liked ? 'delete' : 'post',
      data: returnTo ? { returnTo } : {},
      preserveScroll: true,
      preserveState: true,
      preserveUrl: true,
      async: true,
      onSuccess: (page) => {
        if (page.component !== (returnTo ? 'profile_feed' : 'feed')) return
        const feed = page.props.feed as { posts: LikeState[] }
        const updated = feed.posts.find((item) => item.id === post.id)
        onChange(
          updated || {
            ...post,
            isLikedByCurrentUser: !liked,
            likesCount: Math.max(0, post.likesCount + (liked ? -1 : 1)),
          }
        )
      },
      onError: reportError,
      onHttpException: () => {
        reportError()
        return false
      },
      onNetworkError: () => {
        reportError()
        return false
      },
      onFinish: () => {
        busy.current = false
        setPending(false)
      },
    })
  }

  return (
    <div className="flex items-center gap-2 pt-3 whitespace-nowrap">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={pending}
        onClick={toggle}
        aria-label={post.isLikedByCurrentUser ? 'Unlike post' : 'Like post'}
        aria-pressed={post.isLikedByCurrentUser}
      >
        <Heart
          aria-hidden="true"
          className={post.isLikedByCurrentUser ? 'fill-red-600 text-red-600' : ''}
        />
      </Button>
      <span className="text-sm" aria-live="polite">
        {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
      </span>
    </div>
  )
}
