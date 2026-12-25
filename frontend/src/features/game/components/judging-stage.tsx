import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Maximize2, Sparkles, Star, Users } from 'lucide-react'
import type {
  CurrentDrawing,
  LiveCommentEvent,
  Room,
  RoundState,
} from '../../../shared/api/types'
import { Avatar } from '../../../shared/components/avatar'
import { ErrorNotice } from '../../../shared/components/error-notice'
import { Modal } from '../../../shared/components/modal'
import { getApiErrorMessage, getApiErrorStatus } from '../../../shared/api/http'
import { postComment, submitRating } from '../api/game.api'
import { CommentPanel } from './comment-panel'
import { JudgingTimer } from './judging-timer'
import { RatingScale } from './rating-scale'
import { playSound } from '../../../shared/audio/audio.service'

interface JudgingStageProps {
  room: Room
  round: RoundState
  drawing: CurrentDrawing
  playerId: number
  liveComments: LiveCommentEvent[]
}

export function JudgingStage({
  room,
  round,
  drawing,
  playerId,
  liveComments,
}: JudgingStageProps) {
  const queryClient = useQueryClient()
  const [selectedScore, setSelectedScore] = useState<number | null>(null)
  const [myScore, setMyScore] = useState<number | null>(null)
  const [localComments, setLocalComments] = useState<LiveCommentEvent[]>([])
  const [zoomOpen, setZoomOpen] = useState(false)
  const previousRatingsCount = useRef(drawing.ratings_count)

  const players = room.players ?? []
  const owner = players.find((player) => player.id === drawing.owner_player_id)
  const ownerNickname = drawing.owner_nickname ?? owner?.nickname ?? 'Pemain'
  const isOwner = drawing.owner_player_id === playerId
  const connectedPlayers = players.filter((player) => player.is_connected)
  const eligibleVoters = connectedPlayers.filter(
    (player) => player.id !== drawing.owner_player_id,
  )
  const eligibleCount = eligibleVoters.length
  const ratingProgress =
    eligibleCount > 0 ? Math.min(1, drawing.ratings_count / eligibleCount) : 1

  useEffect(() => {
    const previousCount = previousRatingsCount.current
    if (drawing.ratings_count > previousCount) {
      playSound('rating')
      if (eligibleCount > 0 && previousCount < eligibleCount && drawing.ratings_count >= eligibleCount) {
        playSound('ratingsComplete')
      }
    }
    previousRatingsCount.current = drawing.ratings_count
  }, [drawing.ratings_count, eligibleCount])

  const ratingMutation = useMutation({
    mutationFn: (score: number) => submitRating(drawing.id, score),
    onSuccess: (_rating, score) => {
      setMyScore(score)
      void queryClient.invalidateQueries({ queryKey: ['room', room.code] })
    },
    onError: (error) => {
      playSound('error')
      if (getApiErrorStatus(error) === 409) {
        if (selectedScore !== null) {
          setMyScore(selectedScore)
        }

        void queryClient.invalidateQueries({ queryKey: ['room', room.code] })
      }
    },
  })

  const commentMutation = useMutation({
    mutationFn: (body: string) => postComment(drawing.id, body),
    onSuccess: (comment) => {
      setLocalComments((current) => {
        if (current.some((item) => item.comment_id === comment.id)) {
          return current
        }

        return [
          ...current,
          {
            comment_id: comment.id,
            drawing_id: drawing.id,
            nickname: comment.player_nickname ?? 'Kamu',
            avatar: comment.player_avatar ?? null,
            avatar_url: comment.player_avatar_url ?? null,
            background_color: comment.player_background_color ?? '#F4D35E',
            body: comment.body,
            created_at: comment.created_at,
          },
        ]
      })
    },
    onError: () => playSound('error'),
  })

  const comments = useMemo(() => {
    const merged = new Map<number, LiveCommentEvent>()

    for (const comment of [...liveComments, ...localComments]) {
      if (comment.drawing_id === drawing.id) {
        merged.set(comment.comment_id, comment)
      }
    }

    return [...merged.values()].sort(
      (first, second) => Date.parse(first.created_at) - Date.parse(second.created_at),
    )
  }, [drawing.id, liveComments, localComments])

  async function handleSendComment(body: string): Promise<boolean> {
    try {
      await commentMutation.mutateAsync(body)
      return true
    } catch {
      return false
    }
  }

  function handleRate() {
    if (selectedScore === null || myScore !== null || isOwner || ratingMutation.isPending) {
      return
    }

    ratingMutation.mutate(selectedScore)
  }

  const drawingNumber = drawing.review_order ?? 1
  const totalDrawings = Math.max(round.drawings_count, drawingNumber)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card relative overflow-hidden p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="chip">
              <Star className="size-3.5 text-accent" />
              Gambar {drawingNumber} / {totalDrawings}
            </span>
            {round.theme && <span className="chip">{round.theme.title}</span>}
          </div>
          <span className="chip">
            <Users className="size-3.5 text-accent" />
            {drawing.ratings_count}/{Math.max(eligibleCount, drawing.ratings_count)} penilaian
          </span>
        </div>

        <div className="px-1 pb-3">
          <JudgingTimer target={round.judging_ends_at} total={room.judge_time} />
        </div>

        <div className="sketch-frame relative mx-auto w-fit max-w-full overflow-hidden rounded-[20px] border border-line bg-canvas p-1.5">
          <img
            src={drawing.image_url}
            alt={`Gambar dari ${ownerNickname}`}
            className="judging-preview mx-auto block w-auto max-w-full rounded-[14px] object-contain"
          />
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="btn btn-secondary btn-sm absolute right-3 top-3 border-line/80 bg-surface/90 backdrop-blur-sm"
          >
            <Maximize2 className="size-3.5" />
            <span className="hidden sm:inline">Perbesar</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 px-1">
          <Avatar name={ownerNickname} emoji={owner?.avatar} profileColor={owner?.background_color} imageUrl={owner?.avatar_url} size="md" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Karya</p>
            <p className="truncate font-display text-lg font-extrabold leading-tight text-ink">
              {ownerNickname}
            </p>
          </div>
          {isOwner && (
            <span className="chip border-accent/50 bg-accent/15 text-ink">
              <Sparkles className="size-3.5 text-accent" />
              Gambarmu
            </span>
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-ink">Beri nilai</p>
            </div>
            <span className="chip bg-surface text-ink">
              {drawing.ratings_count}/{Math.max(eligibleCount, drawing.ratings_count)} sudah
              menilai
            </span>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${ratingProgress * 100}%` }}
            />
          </div>

          <div className="mt-4">
            {isOwner ? (
              <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-ink">Ini gambarmu sendiri</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Kamu tidak bisa menilai karyamu, tapi boleh ikut berkomentar. Nilai dari
                    teman-teman akan dijumlahkan di akhir ronde.
                  </p>
                </div>
              </div>
            ) : myScore !== null ? (
              <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-success text-white">
                  <Check className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-ink">
                    Nilai {myScore} terkirim!
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Menunggu penilai lain. Gambar berikutnya muncul otomatis.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <RatingScale
                  value={selectedScore}
                  onChange={setSelectedScore}
                  disabled={ratingMutation.isPending}
                />

                {ratingMutation.error && (
                  <div className="mt-3">
                    <ErrorNotice message={getApiErrorMessage(ratingMutation.error)} />
                  </div>
                )}

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    className="btn btn-primary w-full sm:w-auto"
                    onClick={handleRate}
                    disabled={
                      selectedScore === null || ratingMutation.isPending
                    }
                  >
                    {ratingMutation.isPending ? (
                      'Mengirim nilai…'
                    ) : (
                      <>
                        <Star className="size-4" />
                        Kirim nilai
                        {selectedScore !== null && <span>· {selectedScore}</span>}
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <aside className="grid gap-3 lg:sticky lg:top-[78px]">
        <CommentPanel
          comments={comments}
          onSend={handleSendComment}
          sending={commentMutation.isPending}
          error={
            commentMutation.error ? getApiErrorMessage(commentMutation.error) : null
          }
          className="h-[430px] lg:h-[calc(100dvh-140px)]"
        />
      </aside>

      <Modal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`Karya ${ownerNickname}`}
        description={`Ronde ${round.round_number} · ${round.theme?.title ?? 'Tema misterius'}`}
        className="max-w-4xl"
      >
        <div className="rounded-2xl border border-line bg-canvas p-2">
          <img
            src={drawing.image_url}
            alt={`Gambar dari ${ownerNickname}`}
            className="w-full rounded-xl object-contain"
          />
        </div>
      </Modal>
    </div>
  )
}
