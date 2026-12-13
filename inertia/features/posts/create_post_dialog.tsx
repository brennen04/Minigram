import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useForm } from '@inertiajs/react'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export default function CreatePostDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const previewRef = useRef<string | null>(null)
  const [requestError, setRequestError] = useState('')
  const form = useForm<{ image: File | null; caption: string }>({ image: null, caption: '' })

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    []
  )

  function resetForm() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = null
    setPreview(null)
    setRequestError('')
    form.resetAndClearErrors()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRequestError('')
    form.post('/posts', {
      forceFormData: true,
      onSuccess: () => {
        resetForm()
        setOpen(false)
        onCreated()
        toast.success('Post shared.')
      },
      onHttpException: () => {
        setRequestError('Could not create the post. Please try again.')
        return false
      },
      onNetworkError: () => {
        setRequestError('Connection failed. Please try again.')
        return false
      },
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!form.processing) {
          if (!next) resetForm()
          setOpen(next)
        }
      }}
    >
      <DialogTrigger render={<Button size="icon" aria-label="Create post" />}>
        <Plus aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create post</DialogTitle>
          <DialogDescription>Share one photo with the community.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="min-w-0 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="post-image">Photo</Label>
            <Input
              id="post-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              className="min-w-0 max-w-full"
              aria-invalid={!!form.errors.image}
              aria-describedby="image-help image-error"
              onChange={(event) => {
                const file = event.target.files?.[0] || null
                if (previewRef.current) URL.revokeObjectURL(previewRef.current)
                previewRef.current = file ? URL.createObjectURL(file) : null
                setPreview(previewRef.current)
                form.setData('image', file)
                form.clearErrors('image')
              }}
            />
            <p id="image-help" className="text-sm text-muted-foreground">
              JPEG, PNG, or WebP, up to 5 MB.
            </p>
            {form.errors.image && (
              <p id="image-error" className="text-sm text-destructive" role="alert">
                {form.errors.image}
              </p>
            )}
          </div>
          {preview && (
            <img
              src={preview}
              alt="Selected photo preview"
              className="max-h-[min(16rem,35dvh)] w-full max-w-full rounded-md object-contain"
            />
          )}
          <div className="space-y-2">
            <Label htmlFor="post-caption">Caption (optional)</Label>
            <Textarea
              id="post-caption"
              value={form.data.caption}
              maxLength={128}
              wrap="soft"
              className="field-sizing-fixed min-w-0 max-w-full break-all"
              aria-invalid={!!form.errors.caption}
              onChange={(event) => form.setData('caption', event.target.value)}
            />
            <p className="text-sm text-muted-foreground">{form.data.caption.length}/128</p>
            {form.errors.caption && (
              <p className="text-sm text-destructive" role="alert">
                {form.errors.caption}
              </p>
            )}
          </div>
          {requestError && (
            <p role="alert" className="text-sm text-destructive">
              {requestError}
            </p>
          )}
          <Button type="submit" disabled={form.processing}>
            {form.processing ? 'Sharing…' : 'Share post'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
