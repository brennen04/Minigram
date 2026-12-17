import { Drawer } from '@base-ui/react/drawer'
import { X } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { router, useForm } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import type { SelectedComments } from '@/pages/feed'
import { useEffect, useState, type FormEvent } from 'react'
import { urlFor } from '~/client'

export default function CommentsView({
  data,
  loading,
  error,
  onClose,
  onRetry,
  postId,
  onChanged,
  returnTo,
}: {
  data: SelectedComments | null
  loading: boolean
  error: boolean
  onClose: () => void
  onRetry: () => void
  postId: number
  onChanged: (delta: number) => void
  returnTo?: string
}) {
  const form = useForm({ content: '', returnTo: returnTo || '' })
  const editForm = useForm({ content: '', returnTo: returnTo || '' })
  const [editing, setEditing] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const busy = form.processing || editForm.processing || deleting !== null
  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || editing === null || !editForm.data.content.trim()) return
    setActionError('')
    editForm.patch(urlFor('comments.update', { id: editing }), {
      preserveScroll: true,
      preserveState: true,
      preserveUrl: true,
      onSuccess: (page) => {
        if (page.component !== (returnTo ? 'profile_feed' : 'feed')) return
        setEditing(null)
        editForm.resetAndClearErrors()
        onChanged(0)
      },
      onHttpException: () => {
        setActionError('Could not edit your comment. Please try again.')
        return false
      },
      onNetworkError: () => {
        setActionError('Connection failed. Please try again.')
        return false
      },
    })
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !form.data.content.trim()) return
    setActionError('')
    form.post(urlFor('comments.store', { id: postId }), {
      preserveScroll: true,
      preserveState: true,
      preserveUrl: true,
      onSuccess: (page) => {
        if (page.component !== (returnTo ? 'profile_feed' : 'feed')) return
        form.resetAndClearErrors()
        onChanged(1)
      },
      onHttpException: () => {
        setActionError('Could not post your comment. Please try again.')
        return false
      },
      onNetworkError: () => {
        setActionError('Connection failed. Please try again.')
        return false
      },
    })
  }
  function remove(id: number) {
    if (busy) return
    setDeleting(id)
    setActionError('')
    router.delete(urlFor('comments.destroy', { id }), {
      data: returnTo ? { returnTo } : {},
      preserveScroll: true,
      preserveState: true,
      preserveUrl: true,
      onSuccess: (page) => {
        if (page.component === (returnTo ? 'profile_feed' : 'feed')) onChanged(-1)
      },
      onError: () => setActionError('Could not delete your comment. Please try again.'),
      onHttpException: () => {
        setActionError('Could not delete your comment. Please try again.')
        return false
      },
      onNetworkError: () => {
        setActionError('Connection failed. Please try again.')
        return false
      },
      onFinish: () => setDeleting(null),
    })
  }
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)')
    const update = () => setMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const contents = (
    <>
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="font-semibold">Comments</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close comments"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {loading ? (
          <p role="status">Loading comments…</p>
        ) : error ? (
          <div role="alert">
            <p>Could not load comments.</p>
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : data?.comments.length ? (
          <ul className="space-y-4">
            {data.comments.map((comment) => (
              <li key={comment.id} className="flex gap-3">
                <Link
                  route="users.show"
                  routeParams={{ username: comment.username }}
                  aria-label={`View ${comment.username}'s profile`}
                >
                  <Avatar aria-hidden="true">
                    {comment.avatarUrl && <AvatarImage src={comment.avatarUrl} alt="" />}
                    <AvatarFallback>{comment.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    route="users.show"
                    routeParams={{ username: comment.username }}
                    className="text-sm font-semibold hover:underline"
                  >
                    @{comment.username}
                  </Link>
                  {editing === comment.id ? (
                    <form onSubmit={saveEdit} className="space-y-2">
                      <label htmlFor={`edit-comment-${comment.id}`} className="sr-only">
                        Edit your comment
                      </label>
                      <Textarea
                        id={`edit-comment-${comment.id}`}
                        className="h-12 min-h-12"
                        value={editForm.data.content}
                        maxLength={256}
                        disabled={busy}
                        aria-invalid={!!editForm.errors.content}
                        onChange={(event) => {
                          editForm.setData('content', event.target.value)
                          editForm.clearErrors('content')
                        }}
                      />
                      <p className="text-xs text-muted-foreground">
                        {editForm.data.content.length}/256
                      </p>
                      {editForm.errors.content && (
                        <p role="alert" className="text-sm text-destructive">
                          {editForm.errors.content}
                        </p>
                      )}
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={busy}
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          size="xs"
                          disabled={busy || !editForm.data.content.trim()}
                        >
                          {editForm.processing ? 'Saving…' : 'Save'}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm">{comment.content}</p>
                  )}
                  {comment.canDelete && editing !== comment.id && (
                    <div className="flex">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        aria-label="Edit your comment"
                        onClick={() => {
                          setActionError('')
                          editForm.clearErrors()
                          editForm.setData('content', comment.content)
                          setEditing(comment.id)
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        onClick={() => remove(comment.id)}
                        aria-label="Delete your comment"
                      >
                        {deleting === comment.id ? 'Deleting…' : 'Delete'}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        )}
      </div>
      <form onSubmit={submit} className="space-y-2 border-t p-4">
        <label htmlFor="comment-content" className="sr-only">
          Add a comment
        </label>
        <Textarea
          id="comment-content"
          placeholder="Add a comment…"
          value={form.data.content}
          maxLength={256}
          disabled={busy}
          aria-invalid={!!form.errors.content}
          aria-describedby="comment-help comment-error"
          onChange={(event) => {
            form.setData('content', event.target.value)
            form.clearErrors('content')
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span id="comment-help" className="text-xs text-muted-foreground">
            {form.data.content.length}/256
          </span>
          <Button type="submit" disabled={busy || loading || error || !form.data.content.trim()}>
            {form.processing ? 'Posting…' : 'Post'}
          </Button>
        </div>
        {(form.errors.content || actionError) && (
          <p id="comment-error" role="alert" className="text-sm text-destructive">
            {form.errors.content || actionError}
          </p>
        )}
      </form>
    </>
  )
  return (
    <>
      {!mobile && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) onClose()
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="flex h-[min(36rem,75vh)] max-w-lg flex-col gap-0 overflow-hidden p-0"
          >
            <DialogTitle className="sr-only">Comments</DialogTitle>
            {contents}
          </DialogContent>
        </Dialog>
      )}
      {mobile && (
        <Drawer.Root
          open
          onOpenChange={(open) => {
            if (!open) onClose()
          }}
        >
          <Drawer.Portal>
            <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/50 md:hidden" />
            <Drawer.Viewport className="fixed inset-0 z-50 flex items-end md:hidden">
              <Drawer.Popup className="flex h-[min(75dvh,40rem)] w-full flex-col overflow-hidden rounded-t-2xl bg-background outline-none">
                <Drawer.Title className="sr-only">Comments</Drawer.Title>
                <div
                  aria-hidden="true"
                  className="mx-auto mt-2 h-1 w-10 rounded-full bg-muted-foreground/40"
                />
                {contents}
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      )}
    </>
  )
}
