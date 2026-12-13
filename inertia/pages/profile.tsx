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
import { router, useForm } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import FollowListDialog from '@/features/follows/follow_list_dialog'

type Profile = {
  id: number
  username: string
  fullName: string | null
  bio: string | null
  avatarUrl: string | null
  canEdit: boolean
  followersCount: number
  followingCount: number
  isFollowing: boolean
  posts: { id: number; imageUrl: string; caption: string | null }[]
}

export default function ProfilePage({
  profile,
}: {
  profile: Profile
  followList?: {
    users: { id: number; username: string; avatarUrl: string | null }[]
    nextCursor: number | null
  } | null
}) {
  const [editing, setEditing] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [removePhoto, setRemovePhoto] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [followError, setFollowError] = useState('')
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
    setRemovePhoto(false)
    setRequestError('')
    setEditing(open)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRequestError('')
    const saveProfile = () =>
      form.patch('/settings/profile', {
        preserveScroll: true,
        onSuccess: () => {
          setEditing(false)
          if (removePhoto) toast.error('Profile saved and photo removed.')
          else toast.success('Profile saved.')
        },
        onHttpException: () => {
          setRequestError('Could not update profile. Please try again.')
          return false
        },
        onNetworkError: () => {
          setRequestError('Connection failed. Please try again.')
          return false
        },
      })
    if (!avatarForm.data.image && !removePhoto) {
      saveProfile()
      return
    }
    let photoSaved = false
    const options = {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => {
        photoSaved = true
        avatarForm.reset()
        setRemovePhoto(false)
      },
      onFinish: () => {
        if (photoSaved) saveProfile()
      },
      onHttpException: () => {
        setRequestError('Could not update photo. Please try again.')
        return false as const
      },
      onNetworkError: () => {
        setRequestError('Connection failed. Please try again.')
        return false as const
      },
    }
    if (avatarForm.data.image) avatarForm.post('/settings/profile/avatar', options)
    else avatarForm.delete('/settings/profile/avatar', options)
  }
  function toggleFollow() {
    if (followLoading) return
    setFollowLoading(true)
    setFollowError('')
    const options = {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => {
        toast(
          profile.isFollowing
            ? `You unfollowed @${profile.username}.`
            : `You're now following @${profile.username}.`
        )
      },
      onError: () => setFollowError('Could not update follow. Please try again.'),
      onHttpException: () => {
        setFollowError('Could not update follow. Please try again.')
        return false as const
      },
      onNetworkError: () => {
        setFollowError('Connection failed. Please try again.')
        return false as const
      },
      onFinish: () => setFollowLoading(false),
    }
    const url = `/users/${profile.id}/follow`
    if (profile.isFollowing) router.delete(url, options)
    else router.post(url, {}, options)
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
                      <div className="flex flex-col items-center gap-3 text-center">
                        <label htmlFor="profile-avatar" className="block">
                          Profile photo
                        </label>
                        <Avatar className="size-20" aria-hidden="true">
                          {!removePhoto &&
                            ((avatarForm.data.image && preview) || profile.avatarUrl) && (
                              <AvatarImage
                                src={
                                  (avatarForm.data.image && preview) ||
                                  profile.avatarUrl ||
                                  undefined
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
                          className="w-auto max-w-full"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={avatarForm.processing || form.processing}
                          onChange={(event) => {
                            const file = event.target.files?.[0] || null
                            avatarForm.setData('image', file)
                            setRemovePhoto(false)
                            setPreview(file ? URL.createObjectURL(file) : null)
                            avatarForm.clearErrors()
                          }}
                        />
                        <p className="text-sm text-muted-foreground">
                          JPEG, PNG or WebP, up to 5 MB.
                        </p>
                        {avatarForm.errors.image && <p role="alert">{avatarForm.errors.image}</p>}
                        {profile.avatarUrl && !avatarForm.data.image && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={avatarForm.processing || form.processing}
                            onClick={() => setRemovePhoto(!removePhoto)}
                          >
                            {removePhoto ? 'Keep photo' : 'Remove photo'}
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
                        <Button type="submit" disabled={form.processing || avatarForm.processing}>
                          Save
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
              {!profile.canEdit && (
                <Button
                  type="button"
                  variant={profile.isFollowing ? 'outline' : 'default'}
                  disabled={followLoading}
                  onClick={toggleFollow}
                  className={followLoading ? 'follow-loading' : undefined}
                >
                  {followLoading
                    ? profile.isFollowing
                      ? 'Unfollowing…'
                      : 'Following…'
                    : profile.isFollowing
                      ? 'Following'
                      : 'Follow'}
                </Button>
              )}
            </div>
            <FollowListDialog
              username={profile.username}
              followersCount={profile.followersCount}
              followingCount={profile.followingCount}
            />
            {followError && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {followError}
              </p>
            )}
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
              <Link
                route="users.posts.show"
                routeParams={{ username: profile.username, id: post.id }}
                aria-label={`View post by ${profile.username}`}
              >
                <CardContent className="p-0">
                  <img
                    src={post.imageUrl}
                    alt={`Photo shared by ${profile.username}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  {post.caption && <p className="p-3 text-sm break-words">{post.caption}</p>}
                </CardContent>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
