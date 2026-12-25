import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import type { LiveCommentEvent } from '../../../shared/api/types'
import { Avatar } from '../../../shared/components/avatar'
import { cn } from '../../../shared/lib/cn'
import { formatTime } from '../../../shared/lib/format'

interface CommentPanelProps {
  comments: LiveCommentEvent[]
  onSend: (body: string) => Promise<boolean>
  sending: boolean
  disabled?: boolean
  error?: string | null
  className?: string
}

export function CommentPanel({
  comments,
  onSend,
  sending,
  disabled = false,
  error,
  className,
}: CommentPanelProps) {
  const [body, setBody] = useState('')
  const [cooldown, setCooldown] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const cooldownTimer = useRef<number | null>(null)

  useEffect(() => {
    const list = listRef.current

    if (!list) {
      return
    }

    list.scrollTop = list.scrollHeight
  }, [comments.length])

  useEffect(() => {
    return () => {
      if (cooldownTimer.current !== null) {
        window.clearTimeout(cooldownTimer.current)
      }
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = body.trim()

    if (!trimmed || sending || cooldown || disabled) {
      return
    }

    const sent = await onSend(trimmed)

    if (!sent) {
      return
    }

    setBody('')
    setCooldown(true)

    if (cooldownTimer.current !== null) {
      window.clearTimeout(cooldownTimer.current)
    }

    cooldownTimer.current = window.setTimeout(() => setCooldown(false), 1_100)
  }

  const canSend = body.trim().length > 0 && !sending && !cooldown && !disabled

  return (
    <div className={cn('card flex min-h-0 flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
          <MessageCircle className="size-4 text-accent" />
          Komentar langsung
        </p>
        <span className="chip h-6 px-2 text-[0.68rem]">{comments.length}</span>
      </div>

      <div
        ref={listRef}
        className="scrollbar-thin min-h-[180px] flex-1 space-y-3 overflow-y-auto px-3.5 py-3"
        aria-live="polite"
        aria-label="Komentar penonton"
      >
        {comments.length === 0 ? (
          <div className="grid h-full min-h-[150px] place-items-center px-4 text-center">
            <div>
              <MessageCircle className="mx-auto size-7 text-line" />
              <p className="mt-2 text-xs font-semibold text-muted">
                Belum ada komentar.
                <br />
                Jadilah yang pertama mencairkan suasana.
              </p>
            </div>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.comment_id} className="flex items-start gap-2">
              <Avatar name={comment.nickname} emoji={comment.avatar} profileColor={comment.background_color} imageUrl={comment.avatar_url} size="xs" className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[0.7rem] font-extrabold text-ink">
                    {comment.nickname}
                  </p>
                  <span className="shrink-0 text-[0.6rem] font-semibold text-muted">
                    {formatTime(comment.created_at)}
                  </span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink">
                  {comment.body}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-line p-3">
        {error && (
          <p role="alert" className="mb-2 rounded-xl bg-danger/10 px-2.5 py-1.5 text-[0.68rem] font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="judging-comment" className="sr-only">
              Tulis komentar
            </label>
            <textarea
              id="judging-comment"
              value={body}
              onChange={(event) => setBody(event.target.value.slice(0, 200))}
              placeholder="Tulis komentar lucumu…"
              rows={2}
              maxLength={200}
              disabled={disabled}
              className="field min-h-[44px] resize-none py-2 text-xs leading-relaxed"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <p className="mt-1 text-right text-[0.6rem] font-semibold text-muted">
              {body.length}/200 · Enter untuk kirim
            </p>
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-icon size-10 shrink-0"
            disabled={!canSend}
            aria-label="Kirim komentar"
          >
            <Send className="size-4" />
          </button>
        </div>
      </form>
    </div>
  )
}
