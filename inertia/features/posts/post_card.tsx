import { Link } from '@adonisjs/inertia/react'
import { MessageCircle } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import LikeButton from '@/features/posts/like_button'
import PostActions from '@/features/posts/post_actions'

export type FeedPost = {
  id: number
  imageUrl: string
  caption: string | null
  author: { username: string; avatarUrl: string | null }
  likesCount: number
  commentsCount: number
  isLikedByCurrentUser: boolean
  canDelete: boolean
}

type LikeState = Pick<FeedPost, 'id' | 'likesCount' | 'isLikedByCurrentUser'>

export default function PostCard({
  post,
  onLikeChange,
  onOpenComments,
  onDeleted,
  onCaptionChanged,
  returnTo,
}: {
  post: FeedPost
  onLikeChange: (updated: LikeState) => void
  onOpenComments?: () => void
  onDeleted?: () => void
  onCaptionChanged: (caption: string | null) => void
  returnTo?: string
}) {
  return (
    <Card className="min-w-0 gap-0 py-0">
      <CardHeader className="flex flex-row items-center gap-3 py-4">
        <Link
          route="users.show"
          routeParams={{ username: post.author.username }}
          aria-label={`View ${post.author.username}'s profile`}
        >
          <Avatar aria-hidden="true">
            {post.author.avatarUrl && <AvatarImage src={post.author.avatarUrl} alt="" />}
            <AvatarFallback>{post.author.username.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <Link
          route="users.show"
          routeParams={{ username: post.author.username }}
          className="font-semibold hover:underline"
        >
          @{post.author.username}
        </Link>
        {post.canDelete && onDeleted && (
          <div className="ml-auto">
            <PostActions
              postId={post.id}
              caption={post.caption}
              onCaptionChanged={onCaptionChanged}
              onDeleted={onDeleted}
              returnTo={returnTo}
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <LikeButton post={post} onChange={onLikeChange} returnTo={returnTo} />
          {onOpenComments && (
            <Button
              variant="ghost"
              className="mt-3 gap-2 text-sm font-normal"
              onClick={onOpenComments}
              aria-label={`View ${post.commentsCount} comments`}
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
            </Button>
          )}
        </div>
        {post.caption && <p className="pt-4 whitespace-pre-wrap break-words">{post.caption}</p>}
      </CardContent>
    </Card>
  )
}
