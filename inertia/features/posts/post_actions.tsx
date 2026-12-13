import { router } from '@inertiajs/react'
import { Ellipsis } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
  onDeleted,
  returnTo,
}: {
  postId: number
  onDeleted: () => void
  returnTo?: string
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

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
