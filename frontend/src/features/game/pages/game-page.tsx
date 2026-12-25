import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DoorOpen, PencilLine } from 'lucide-react'
import type { LiveCommentEvent, RoundState } from '../../../shared/api/types'
import { getApiErrorMessage, getApiErrorStatus } from '../../../shared/api/http'
import { EmptyState } from '../../../shared/components/empty-state'
import { ErrorNotice } from '../../../shared/components/error-notice'
import { Modal } from '../../../shared/components/modal'
import { SiteHeader } from '../../../shared/components/site-header'
import { LoadingScreen, Spinner } from '../../../shared/components/spinner'
import { DoodleStar } from '../../../shared/components/doodles'
import { useDrawingStore } from '../../../shared/hooks/canvas-store'
import { playSound } from '../../../shared/audio/audio.service'
import { useAudioScene } from '../../../shared/audio/use-audio-scene'
import { usePageTitle } from '../../../shared/hooks/use-page-title'
import { getRoom, leaveRoom, reconnectRoom } from '../../rooms/api/rooms.api'
import { useRoomRealtime } from '../../rooms/hooks/use-room-realtime'
import { JoinRoomPanel } from '../../rooms/components/join-room-panel'
import { isSessionMemberOfRoom, usePlayerSession } from '../../session/session.store'
import { DrawingStage } from '../components/drawing-stage'
import { GameHeader } from '../components/game-header'
import { JudgingStage } from '../components/judging-stage'

export function GamePage() {
  const { code } = useParams()
  const roomCode = code?.toUpperCase() ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const session = usePlayerSession()
  const clearRoom = usePlayerSession((state) => state.clearRoom)
  const isMember = isSessionMemberOfRoom(session, roomCode)
  const reconnectStarted = useRef(false)
  const seenCommentIds = useRef(new Set<number>())
  const previousPhase = useRef<{ roundId: number; phase: string } | null>(null)
  const previousDrawingId = useRef<number | null>(null)
  const [liveComments, setLiveComments] = useState<LiveCommentEvent[]>([])
  const [leaveOpen, setLeaveOpen] = useState(false)

  const roomQuery = useQuery({
    queryKey: ['room', roomCode],
    queryFn: () => getRoom(roomCode),
    enabled: isMember && roomCode.length === 6,
    refetchInterval: 3_000,
  })

  const activeRound = roomQuery.data?.round ?? null
  const phase = activeRound?.phase
  const activeRoundId = activeRound?.id
  const drawingId = activeRound?.current_drawing?.id ?? null

  useAudioScene(phase === 'drawing' ? 'drawing' : phase === 'judging' ? 'judging' : null)

  useEffect(() => {
    if (!activeRoundId || !phase) return

    const previous = previousPhase.current
    if (
      (!previous || previous.roundId !== activeRoundId || previous.phase !== phase) &&
      (phase === 'drawing' || phase === 'judging')
    ) {
      playSound('phaseStart')
    }

    previousPhase.current = { roundId: activeRoundId, phase }
  }, [activeRoundId, phase])

  useEffect(() => {
    if (drawingId !== null && previousDrawingId.current !== null && drawingId !== previousDrawingId.current) {
      playSound('drawing')
    }
    previousDrawingId.current = drawingId
  }, [drawingId])

  usePageTitle(
    roomQuery.data
      ? `Ronde ${activeRound?.round_number ?? roomQuery.data.current_round} — CoretYuk`
      : 'Game — CoretYuk',
  )

  const handleComment = useCallback((comment: LiveCommentEvent) => {
    if (seenCommentIds.current.has(comment.comment_id)) {
      return
    }

    seenCommentIds.current.add(comment.comment_id)
    setLiveComments((current) => [...current.slice(-149), comment])

    if (comment.nickname !== session.nickname) {
      playSound('comment')
    }
  }, [session.nickname])

  useRoomRealtime(isMember ? roomCode : undefined, { onComment: handleComment })

  useEffect(() => {
    if (!isMember || roomCode.length !== 6 || reconnectStarted.current) {
      return
    }

    reconnectStarted.current = true

    void reconnectRoom(roomCode)
      .then((room) => {
        queryClient.setQueryData(['room', roomCode], room)
      })
      .catch((error: unknown) => {
        const status = getApiErrorStatus(error)

        if (status === 401 || status === 404) {
          clearRoom()
          return
        }

        void queryClient.invalidateQueries({ queryKey: ['room', roomCode] })
      })
  }, [clearRoom, isMember, queryClient, roomCode])

  useEffect(() => {
    const status = getApiErrorStatus(roomQuery.error)

    if (status === 401 || status === 404) {
      clearRoom()
    }
  }, [clearRoom, roomQuery.error])

  const roundId = activeRound?.id

  useEffect(() => {
    if (!roomCode || roundId === undefined) {
      return
    }

    useDrawingStore.getState().resetCanvas()
  }, [roomCode, roundId])

  const leaveMutation = useMutation({
    mutationFn: () => leaveRoom(roomCode),
    onSuccess: () => {
      clearRoom()
      queryClient.removeQueries({ queryKey: ['room', roomCode] })
      navigate('/', { replace: true })
    },
    onError: (error) => {
      playSound('error')
      if (getApiErrorStatus(error) === 409) {
        setLeaveOpen(false)
        void queryClient.invalidateQueries({ queryKey: ['room', roomCode] })
      }
    },
  })

  if (roomCode.length !== 6 || !isMember || session.playerId === null) {
    return <JoinRoomPanel code={roomCode} />
  }

  if (roomQuery.isPending) {
    return <LoadingScreen label="Menyiapkan papan gambar…" />
  }

  if (roomQuery.error) {
    const status = getApiErrorStatus(roomQuery.error)

    if (status === 401 || status === 404) {
      return <JoinRoomPanel code={roomCode} />
    }

    return (
      <div className="min-h-dvh bg-bg">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
          <EmptyState
            title="Game tidak bisa dibuka"
            description={getApiErrorMessage(roomQuery.error)}
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void roomQuery.refetch()}
              >
                Coba lagi
              </button>
            }
            backTo="/"
            backLabel="Ke beranda"
          />
        </main>
      </div>
    )
  }

  if (!roomQuery.data) {
    return <LoadingScreen label="Menyiapkan papan gambar…" />
  }

  const room = roomQuery.data

  if (room.status === 'waiting') {
    return <Navigate to={`/rooms/${room.code}`} replace />
  }

  if (room.status === 'finished') {
    return <Navigate to={`/rooms/${room.code}/results`} replace />
  }

  const playerId = session.playerId

  return (
    <div className="min-h-dvh bg-bg">
      <GameHeader room={room} round={activeRound} onLeave={() => setLeaveOpen(true)} />

      <main className="mx-auto w-full max-w-375 px-3 pb-10 pt-4 sm:px-6 sm:pt-5">
        {activeRound === null || phase === 'finished' ? (
          <IntermissionCard round={activeRound} />
        ) : phase === 'drawing' ? (
          <DrawingStage
            key={activeRound.id}
            room={room}
            round={activeRound}
            code={room.code}
            playerId={playerId}
          />
        ) : activeRound.current_drawing ? (
          <JudgingStage
            key={`judging-${activeRound.current_drawing.id}`}
            room={room}
            round={activeRound}
            drawing={activeRound.current_drawing}
            playerId={playerId}
            liveComments={liveComments}
          />
        ) : (
          <IntermissionCard round={activeRound} />
        )}
      </main>

      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Keluar dari game?"
        description="Kamu tidak bisa kembali ke permainan ini setelah keluar. Gambar yang sudah terkirim tetap ikut dinilai teman-teman."
      >
        {leaveMutation.error && (
          <div className="mb-4">
            <ErrorNotice message={getApiErrorMessage(leaveMutation.error)} />
          </div>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setLeaveOpen(false)}
          >
            Lanjut main
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => leaveMutation.mutate()}
            disabled={leaveMutation.isPending}
          >
            <DoorOpen className="size-4" />
            {leaveMutation.isPending ? 'Keluar…' : 'Ya, keluar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function IntermissionCard({ round }: { round: RoundState | null }) {
  return (
    <div className="card relative mx-auto mt-6 max-w-xl overflow-hidden p-8 text-center sm:p-10">
      <DoodleStar className="absolute -right-4 -top-4 size-28 text-accent/25" />
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent">
        <Spinner className="size-6" />
      </span>
      <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
        {round?.phase === 'finished' ? 'Ronde selesai!' : 'Menyiapkan ronde…'}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
        {round?.phase === 'finished'
          ? 'Nilai sedang dijumlahkan. Ronde berikutnya akan muncul otomatis di layar semua pemain.'
          : 'Tunggu sebentar, papan gambar baru sedang disiapkan.'}
      </p>
      <p className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-muted">
        <PencilLine className="size-3.5 text-accent" />
        Jangan tutup halaman ini
      </p>
    </div>
  )
}
