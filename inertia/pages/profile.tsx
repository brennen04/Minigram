import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'

type Profile = {
  username: string
  fullName: string | null
  posts: { id: number; imageUrl: string; caption: string | null }[]
}

export default function ProfilePage({ profile }: { profile: Profile }) {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8" aria-labelledby="profile-name">
      <div className="mb-8 flex items-center gap-4">
        <Avatar size="lg" aria-hidden="true">
          <AvatarFallback>{profile.username.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 id="profile-name" className="text-2xl font-semibold">
            @{profile.username}
          </h1>
          {profile.fullName && <p className="text-muted-foreground">{profile.fullName}</p>}
        </div>
      </div>
      <h2 className="mb-4 text-lg font-semibold">Posts</h2>
      {profile.posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No posts yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {profile.posts.map((post) => (
            <Card key={post.id} className="overflow-hidden py-0">
              <CardContent className="p-0">
                <img
                  src={post.imageUrl}
                  alt={`Photo shared by ${profile.username}`}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                {post.caption && <p className="p-3 text-sm break-words">{post.caption}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
