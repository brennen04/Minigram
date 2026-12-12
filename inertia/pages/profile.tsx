import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { useEffect, useState, type FormEvent } from 'react'

type Profile = {
  username: string
  fullName: string | null
  bio: string | null
  avatarUrl: string | null
  canEdit: boolean
  posts: { id: number; imageUrl: string; caption: string | null }[]
}

export default function ProfilePage({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false)
  const [requestError, setRequestError] = useState('')
  const form = useForm({ fullName: profile.fullName || '', bio: profile.bio || '' })
  const avatarForm = useForm<{ image: File | null }>({ image: null })
  const [preview, setPreview] = useState<string | null>(null)
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])
  function changeEditing(open: boolean) {
    if (form.processing || avatarForm.processing) return
    form.setData({ fullName: profile.fullName || '', bio: profile.bio || '' })
    form.clearErrors()
    avatarForm.reset()
    avatarForm.clearErrors()
    setRequestError('')
    setEditing(open)
  }
  function saveAvatar() {
    setRequestError('')
    avatarForm.post('/settings/profile/avatar', {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => avatarForm.reset(),
      onHttpException: () => {
        setRequestError('Could not save photo. Please try again.')
        return false
      },
      onNetworkError: () => {
        setRequestError('Connection failed. Please try again.')
        return false
      },
    })
  }
  function removeAvatar() {
    setRequestError('')
    avatarForm.delete('/settings/profile/avatar', {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => avatarForm.reset(),
      onHttpException: () => {
        setRequestError('Could not remove photo. Please try again.')
        return false
      },
      onNetworkError: () => {
        setRequestError('Connection failed. Please try again.')
        return false
      },
    })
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
            {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt="" />}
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
                    showCloseButton={!form.processing && !avatarForm.processing}
                    className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] gap-6 overflow-y-auto p-6 sm:max-w-lg"
                  >
                    <DialogHeader>
                      <DialogTitle>Edit profile</DialogTitle>
                      <DialogDescription>Update your photo, name and bio.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="min-w-0 space-y-5">
                      <div className="space-y-3">
                        <label htmlFor="profile-avatar" className="block">
                          Profile photo
                        </label>
                        <Avatar className="size-20" aria-hidden="true">
                          {((avatarForm.data.image && preview) || profile.avatarUrl) && (
                            <AvatarImage
                              src={
                                (avatarForm.data.image && preview) || profile.avatarUrl || undefined
                              }
                              alt=""
                            />
                          )}
                          <AvatarFallback>
                            {profile.username.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <Input
                          id="profile-avatar"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={avatarForm.processing || form.processing}
                          onChange={(event) => {
                            const file = event.target.files?.[0] || null
                            avatarForm.setData('image', file)
                            setPreview(file ? URL.createObjectURL(file) : null)
                            avatarForm.clearErrors()
                          }}
                        />
                        <p className="text-sm text-muted-foreground">
                          JPEG, PNG or WebP, up to 5 MB.
                        </p>
                        {avatarForm.errors.image && <p role="alert">{avatarForm.errors.image}</p>}
                        {avatarForm.data.image && (
                          <p className="text-sm text-muted-foreground">
                            Save the photo before saving your profile.
                          </p>
                        )}
                        {avatarForm.data.image && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={avatarForm.processing || form.processing}
                            onClick={saveAvatar}
                          >
                            {avatarForm.processing ? 'Saving photo…' : 'Save photo'}
                          </Button>
                        )}
                        {profile.avatarUrl && !avatarForm.data.image && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={avatarForm.processing || form.processing}
                            onClick={removeAvatar}
                          >
                            Remove photo
                          </Button>
                        )}
                      </div>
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
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={form.processing || avatarForm.processing}
                          onClick={() => changeEditing(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={
                            form.processing || avatarForm.processing || !!avatarForm.data.image
                          }
                        >
                          Save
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
