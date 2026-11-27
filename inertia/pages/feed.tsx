import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

type FeedPost = {
  id: number
  imageUrl: string
  caption: string | null
  author: { username: string }
}

export default function Feed({
  feed,
}: {
  feed: { posts: FeedPost[]; nextCursor: { createdAt: string; id: number } | null }
}) {
  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12" aria-labelledby="feed-title">
      <div className="mb-8">
        <h1 id="feed-title" className="mt-1 text-3xl font-semibold tracking-tight">
          Your feed
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Moments shared by the community.</p>
      </div>

      {feed.posts.length === 0 ? (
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
          {feed.posts.map((post) => (
            <Card key={post.id} className="gap-0 py-0">
              <CardHeader className="flex flex-row items-center gap-3 py-4">
                <Avatar aria-hidden="true">
                  <AvatarFallback>{post.author.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="font-semibold">@{post.author.username}</span>
              </CardHeader>
              <img
                src={post.imageUrl}
                alt={`Photo shared by ${post.author.username}`}
                loading="lazy"
                className="h-auto w-full object-contain"
              />
              {post.caption && (
                <CardContent className="py-4 whitespace-pre-wrap break-words">
                  {post.caption}
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
      {feed.nextCursor && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          More posts are available. Scrolling is coming soon.
        </p>
      )}
    </section>
  )
}
