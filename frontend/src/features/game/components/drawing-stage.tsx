import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Room, RoundState } from '../../../shared/api/types'
import { Avatar } from '../../../shared/components/avatar'
import { DrawingCanvas } from '../../../shared/components/canvas'
import { useDrawingStore } from '../../../shared/hooks/canvas-store'
import { ErrorNotice } from '../../../shared/components/error-notice'
import { Modal } from '../../../shared/components/modal'
import { Spinner } from '../../../shared/components/spinner'
import { useCountdown } from '../../../shared/hooks/use-countdown'
import { getApiErrorMessage, getApiErrorStatus } from '../../../shared/api/http'
import { cn } from '../../../shared/lib/cn'
import { canvasToUploadFile } from '../../../shared/lib/image'
import { submitDrawing } from '../api/game.api'
import { DrawingToolbar } from './drawing-toolbar'

interface DrawingStageProps {
  room: Room
  round: RoundState
  code: string
  playerId: number
}

export function DrawingStage({ room, round, code, playerId }: DrawingStageProps) {
  const queryClient = useQueryClient()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const submittingRef = useRef(false)
  const submitRef = useRef<() => void>(() => {})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const strokeCount = useDrawingStore((state) => state.strokes.length)
  const countdown = useCountdown(round.drawing_ends_at, room.draw_time)
  const players = room.players ?? []
  const connectedCount = players.filter((player) => player.is_connected).length
  const hasStrokes = strokeCount > 0
  const progressTotal = Math.max(connectedCount, round.drawings_count)
  const progress = progressTotal > 0 ? Math.min(round.drawings_count / progressTotal, 1) : 0

  async function submitSnapshot() {
    if (submitted || submittingRef.current) {
      return
    }

    const canvas = canvasRef.current

    if (!canvas || useDrawingStore.getState().strokes.length === 0) {
      setError('Gambar sesuatu dulu sebelum mengirim.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setError(null)

    try {
      const file = await canvasToUploadFile(canvas)
      await submitDrawing(code, file)
      setSubmitted(true)
      setConfirmOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['room', code] })
    } catch (submitError) {
      if (getApiErrorStatus(submitError) === 409) {
        setSubmitted(true)
        setConfirmOpen(false)
        void queryClient.invalidateQueries({ queryKey: ['room', code] })
      } else {
        setError(getApiErrorMessage(submitError))
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  useEffect(() => {
    submitRef.current = () => {
      if (!submitted) {
        void submitSnapshot()
      }
    }
  })

  useEffect(() => {
    if (!round.drawing_ends_at || submitted || strokeCount === 0) {
      return
    }

    const fireAt = Date.parse(round.drawing_ends_at) - 1_500
    const delay = fireAt - Date.now()

    if (delay <= 0) {
      submitRef.current()
      return
    }

    const timer = window.setTimeout(() => submitRef.current(), delay)

    return () => window.clearTimeout(timer)
  }, [round.drawing_ends_at, strokeCount, submitted])

  return (
    <div className="grid items-start gap-4 lg:mx-auto lg:w-full lg:max-w-[calc(133.333dvh_-_4rem)] lg:grid-cols-[minmax(0,1fr)_290px]">
      <section>
        <div className="relative">
          <span className="tape -top-2 left-8 -rotate-6" />
          <span className="tape -bottom-2 right-8 rotate-3" />

          <div className="sketch-frame relative overflow-hidden border border-line bg-canvas">
            <DrawingCanvas canvasRef={canvasRef} disabled={submitted || submitting} />

            {!hasStrokes && !submitted && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
                <div className="rounded-3xl border-2 border-dashed border-ink/15 px-6 py-5 text-center">
                  <p className="font-display text-xl font-extrabold text-ink/45">
                    Coret idemu di sini
                  </p>
                </div>
              </div>
            )}

            {submitted && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-[#20231f]/80 px-4 py-3 text-sm font-bold text-[#f4f4ed] backdrop-blur-sm">
                <CheckBadge />
                Gambar terkirim. Menunggu pemain lain…
              </div>
            )}

            {submitting && !submitted && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-canvas/70 backdrop-blur-[2px]">
                <div className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-bold text-ink shadow-lg">
                  <Spinner className="size-4 text-accent" />
                  Mengirim gambar…
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3">
          <DrawingToolbar
            onDone={() => setConfirmOpen(true)}
            submitted={submitted}
            disabled={submitted || submitting}
            canSubmit={hasStrokes && !submitted}
          />
        </div>

        {error && (
          <div className="mt-3">
            <ErrorNotice message={error} />
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-on-bg-muted">
          {countdown.expired && !submitted && (
            <span className="font-bold text-danger">Waktu habis</span>
          )}
        </div>
      </section>

      <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div className="card p-5">
          <p className="eyebrow">Progres</p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="font-display text-3xl font-extrabold tabular-nums">
              {round.drawings_count}
              <span className="ml-1 text-base font-bold text-muted">/ {progressTotal}</span>
            </p>
            <span className="chip">gambar masuk</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Semua pemain mendapat tema yang sama. Setelah waktu habis, semua gambar dinilai
            bergiliran.
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">Pemain</p>
            <span className="text-xs font-bold text-muted">{players.length}</span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {players.map((player) => {
              const isMe = player.id === playerId
              const status = !player.is_connected
                ? 'Keluar'
                : isMe && submitted
                  ? 'Selesai'
                  : isMe
                    ? 'Menggambar'
                    : 'Menggambar'

              return (
                <li key={player.id} className="flex items-center gap-2.5">
                  <Avatar name={player.nickname} emoji={player.avatar} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {player.nickname}
                      {isMe && <span className="ml-1 text-accent">(kamu)</span>}
                    </p>
                    <p
                      className={cn(
                        'text-[0.68rem] font-semibold',
                        !player.is_connected
                          ? 'text-danger'
                          : isMe && submitted
                            ? 'text-success'
                            : 'text-muted',
                      )}
                    >
                      {status}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="card relative overflow-hidden p-5 sm:col-span-2 lg:col-span-1">
          <p className="eyebrow">Tema ronde {round.round_number}</p>
          <p className="mt-2 font-display text-xl font-extrabold leading-tight">
            {round.theme?.title ?? 'Tema misterius'}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Gambar apa pun yang menurutmu paling lucu. Tidak ada jawaban yang salah — yang penting
            tetap menghibur.
          </p>
          <div className="halftone absolute -bottom-4 -right-4 size-24 rounded-full opacity-50" />
        </div>
      </aside>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Kirim gambar sekarang?"
        description="Setelah terkirim, kamu tidak bisa mengubah gambarnya lagi. Kalau menunggu timer habis, gambar akan dikirim otomatis."
      >
        {error && (
          <div className="mb-4">
            <ErrorNotice message={error} />
          </div>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)}>
            Lanjut menggambar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void submitSnapshot()}
            disabled={submitting}
          >
            {submitting ? 'Mengirim…' : 'Kirim gambar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function CheckBadge() {
  return (
    <span className="grid size-5 place-items-center rounded-full bg-[#c7f36b] text-[#20231f]">
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3">
        <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
