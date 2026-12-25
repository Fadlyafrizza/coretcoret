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
import { roundPreparationSeconds, readyMessageDuration } from '../../../shared/lib/round-timing'
import { DrawingToolbar } from './drawing-toolbar'
import { DrawingPalette } from './drawing-palette'
import { CheckBadge } from './check-badge'
import { TimerBar } from '../../../shared/components/timer-bar'
import { useDrawingShortcuts } from '../../../shared/hooks/use-drawing-shortcuts'
import { playSound } from '../../../shared/audio/audio.service'

function keepCountdownOpen(): void {}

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
  const [readyMessage, setReadyMessage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const strokeCount = useDrawingStore((state) => state.strokes.length)
  const preparation = useCountdown(round.drawing_starts_at, roundPreparationSeconds)
  const countdown = useCountdown(round.drawing_ends_at, room.draw_time)
  const isPreparing = Boolean(round.drawing_starts_at) && !preparation.expired
  const drawingDisabled = submitted || submitting || isPreparing

  useDrawingShortcuts(canvasRef, !drawingDisabled)
  const players = room.players ?? []
  const connectedCount = players.filter((player) => player.is_connected).length
  const hasStrokes = strokeCount > 0
  const progressTotal = Math.max(connectedCount, round.drawings_count)
  const progress = progressTotal > 0 ? Math.min(round.drawings_count / progressTotal, 1) : 0

  async function submitSnapshot() {
    if (submitted || submittingRef.current || isPreparing) {
      return
    }

    const canvas = canvasRef.current

    if (!canvas || useDrawingStore.getState().strokes.length === 0) {
      playSound('error')
      setError('Gambar sesuatu dulu sebelum mengirim.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setError(null)

    try {
      const file = await canvasToUploadFile(canvas)
      await submitDrawing(code, file)
      playSound('success')
      setSubmitted(true)
      setConfirmOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['room', code] })
    } catch (submitError) {
      if (getApiErrorStatus(submitError) === 409) {
        setSubmitted(true)
        setConfirmOpen(false)
        void queryClient.invalidateQueries({ queryKey: ['room', code] })
      } else {
        playSound('error')
        setError(getApiErrorMessage(submitError))
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  useEffect(() => {
    const startsAt = round.drawing_starts_at ? Date.parse(round.drawing_starts_at) : Number.NaN
    const delay = startsAt - Date.now()

    if (!Number.isFinite(startsAt) || delay <= 0) {
      return
    }

    const readyTimer = window.setTimeout(() => setReadyMessage(true), delay)
    const hideTimer = window.setTimeout(
      () => setReadyMessage(false),
      delay + readyMessageDuration,
    )

    return () => {
      window.clearTimeout(readyTimer)
      window.clearTimeout(hideTimer)
    }
  }, [round.drawing_starts_at])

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
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:mx-auto lg:w-full lg:max-w-[calc(133.333dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_290px]">
      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[104px_minmax(0,1fr)] lg:items-start lg:gap-4">
        <DrawingPalette disabled={drawingDisabled} />

        <div className="min-w-0">
          <div className="relative">
            <span className="tape -top-2 left-8 -rotate-6 hidden lg:block" />
            <span className="tape -bottom-2 right-8 rotate-3 hidden lg:block" />

            <div className="sketch-frame relative overflow-hidden border border-line bg-canvas p-1.5">
              <DrawingCanvas canvasRef={canvasRef} disabled={drawingDisabled} />

              {!hasStrokes && !submitted && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
                  <div className="rounded-3xl border-2 border-dashed border-ink/15 px-6 py-5 text-center">
                    <p className="font-display text-xl font-extrabold text-ink/45">
                      Coret idemu di sini
                    </p>
                  </div>
                </div>
              )}

              {readyMessage && !isPreparing && (
                <div
                  role="status"
                  className="pointer-events-none absolute inset-0 grid place-items-center"
                >
                  <p className="rounded-xl bg-accent px-7 py-4 font-display text-4xl font-extrabold text-accent-ink shadow-sm sm:text-5xl">
                    MULAI!
                  </p>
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
              disabled={drawingDisabled}
              canSubmit={hasStrokes && !submitted && !isPreparing}
            />
          </div>

          {error && (
            <div className="mt-3">
              <ErrorNotice message={error} />
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-on-bg-muted">
            {countdown.expired && !submitted && (
              <span className="rounded-full bg-danger px-2 py-0.5 text-[0.68rem] font-extrabold text-danger-ink">
                Waktu habis
              </span>
            )}
          </div>
        </div>
      </section>

      <aside className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1">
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
                  <Avatar name={player.nickname} emoji={player.avatar} profileColor={player.background_color} size="sm" />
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
          <div className='sm:block hidden'>
            {!isPreparing && <TimerBar target={round.drawing_ends_at} total={room.draw_time} />}

          </div>
          <div className="halftone absolute -bottom-4 -right-4 size-24 rounded-full opacity-50" />
        </div>
      </aside>

      <Modal
        open={isPreparing}
        onClose={keepCountdownOpen}
        title={`Tema ronde ${round.round_number}`}
        description=""
        dismissible={false}
        className="max-w-md text-center"
      >
        <p className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
          {round.theme?.title ?? 'Tema misterius'}
        </p>
        <p className="mt-5 text-sm font-bold text-muted">Mulai dalam</p>
        <p
          aria-live="assertive"
          aria-atomic="true"
          className="mt-1 inline-grid min-w-20 place-items-center rounded-lg bg-accent px-5 py-1 font-display text-6xl font-extrabold tabular-nums text-accent-ink sm:text-7xl"
        >
          {preparation.seconds}
        </p>
      </Modal>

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
