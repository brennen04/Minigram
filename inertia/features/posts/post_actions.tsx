import { router, useForm } from '@inertiajs/react'
import { Ellipsis } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown_menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export default function PostActions({
  postId,
  caption,
  onCaptionChanged,
  onDeleted,
  returnTo,
}: {
  postId: number
  caption: string | null
  onCaptionChanged: (caption: string | null) => void
  onDeleted: () => void
  returnTo?: string
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editError, setEditError] = useState('')
  const form = useForm({ caption: caption || '', returnTo: returnTo || '' })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  function saveCaption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEditError('')
    form.patch(`/posts/${postId}`, {
      preserveScroll: true,
      preserveState: true,
      preserveUrl: !returnTo,
      onSuccess: (page) => {
        if (page.component !== (returnTo ? 'profile_feed' : 'feed')) return
        onCaptionChanged(form.data.caption.trim() || null)
        setEditOpen(false)
        toast.success('Caption updated.')
      },
      onHttpException: () => {
        setEditError('Could not update the caption. Please try again.')
        return false
      },
      onNetworkError: () => {
        setEditError('Connection failed. Please try again.')
        return false
      },
    })
  }

  function remove() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    const reportError = () => setError('Could not delete the post. Please try again.')
    router.delete(`/posts/${postId}`, {
      data: returnTo ? { returnTo } : {},
      preserveScroll: true,
      preserveState: true,
      preserveUrl: !returnTo,
      onSuccess: (page) => {
        if (page.component === 'feed' || page.component === 'profile_feed') {
          onDeleted()
          toast.error('Post deleted.')
        } else if (returnTo && page.component === 'profile') {
          toast.error('Post deleted.')
        }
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
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label="Post options" />}
        >
          <Ellipsis aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            className="cursor-pointer rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-muted"
            onClick={() => {
              form.setData('caption', caption || '')
              form.clearErrors()
              setEditError('')
              setEditOpen(true)
            }}
          >
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer rounded-sm px-2 py-1.5 text-sm text-destructive outline-none data-highlighted:bg-muted"
            onClick={() => {
              setError('')
              setConfirmOpen(true)
            }}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          if (!form.processing) setEditOpen(open)
        }}
      >
        <DialogContent showCloseButton={!form.processing}>
          <DialogHeader>
            <DialogTitle>Edit caption</DialogTitle>
            <DialogDescription>Change or remove the caption on your post.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveCaption} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`caption-${postId}`}>Caption (optional)</Label>
              <Textarea
                id={`caption-${postId}`}
                value={form.data.caption}
                maxLength={128}
                aria-invalid={!!form.errors.caption}
                onChange={(event) => {
                  form.setData('caption', event.target.value)
                  form.clearErrors('caption')
                }}
              />
              <p className="text-sm text-muted-foreground">{form.data.caption.length}/128</p>
              {form.errors.caption && (
                <p role="alert" className="text-sm text-destructive">
                  {form.errors.caption}
                </p>
              )}
            </div>
            {editError && (
              <p role="alert" className="text-sm text-destructive">
                {editError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={form.processing}
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.processing}>
                {form.processing ? 'Saving…' : 'Save caption'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!pending) setConfirmOpen(open)
        }}
      >
        <DialogContent showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              This permanently removes the post, its image, likes, and comments.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? 'Deleting…' : 'Delete post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
