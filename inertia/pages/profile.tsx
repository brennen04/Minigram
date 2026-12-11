import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useForm } from '@inertiajs/react'
import { useState, type FormEvent } from 'react'

type Profile = {
  username: string
  fullName: string | null
  bio: string | null
  canEdit: boolean
  posts: { id: number; imageUrl: string; caption: string | null }[]
}

export default function ProfilePage({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false)
  const [requestError, setRequestError] = useState('')
  const form = useForm({ fullName: profile.fullName || '', bio: profile.bio || '' })
  function changeEditing(open: boolean) {
    if (form.processing) return
    form.setData({ fullName: profile.fullName || '', bio: profile.bio || '' })
    form.clearErrors()
    setRequestError('')
    setEditing(open)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRequestError('')
    form.patch('/settings/profile', {
      preserveScroll: true,
      onSuccess: () => setEditing(false),
      onHttpException: () => {
        setRequestError('Could not update profile. Please try again.')
        return false
      },
      onNetworkError: () => {
        setRequestError('Connection failed. Please try again.')
        return false
      },
    })
  }
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8" aria-labelledby="profile-name">
      <div className="mb-8 border-b border-border pb-8">
        <div className="flex items-start gap-4 sm:gap-6">
          <Avatar className="size-16 sm:size-20" aria-hidden="true">
            <AvatarFallback className="text-xl">
              {profile.username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 id="profile-name" className="break-words text-2xl font-semibold tracking-tight">
                  {profile.fullName || `@${profile.username}`}
                </h1>
                {profile.fullName && (
                  <p className="mt-1 text-sm text-muted-foreground">@{profile.username}</p>
                )}
              </div>
              {profile.canEdit && (
                <Dialog open={editing} onOpenChange={changeEditing}>
                  <DialogTrigger render={<Button variant="outline" />}>Edit profile</DialogTrigger>
                  <DialogContent
                    showCloseButton={!form.processing}
                    className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] gap-6 overflow-y-auto p-6 sm:max-w-lg"
                  >
                    <DialogHeader>
                      <DialogTitle>Edit profile</DialogTitle>
                      <DialogDescription>Update your name and bio.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="min-w-0 space-y-5">
                      <div className="space-y-2">
                        <label htmlFor="profile-name-input">Full name</label>
                        <Input
                          id="profile-name-input"
                          value={form.data.fullName}
                          maxLength={100}
                          onChange={(event) => form.setData('fullName', event.target.value)}
                        />
                        {form.errors.fullName && <p role="alert">{form.errors.fullName}</p>}
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="profile-bio">Bio</label>
                        <Textarea
                          id="profile-bio"
                          className="min-h-24"
                          value={form.data.bio}
                          maxLength={64}
                          onChange={(event) => form.setData('bio', event.target.value)}
                        />
                        <p>{form.data.bio.length}/64</p>
                        {form.errors.bio && <p role="alert">{form.errors.bio}</p>}
                      </div>
                      {requestError && <p role="alert">{requestError}</p>}
                      <div className="flex gap-2">
                        <Button type="submit" disabled={form.processing}>
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={form.processing}
                          onClick={() => changeEditing(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
            {profile.bio && (
              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">
                {profile.bio}
              </p>
            )}
          </div>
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
