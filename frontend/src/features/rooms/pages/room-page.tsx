import { useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { SiteHeader } from '../../../shared/components/site-header'
import { useAudioScene } from '../../../shared/audio/use-audio-scene'
import { playSound } from '../../../shared/audio/audio.service'
import { EmptyState } from '../../../shared/components/empty-state'
import { LoadingScreen } from '../../../shared/components/spinner'
import { getApiErrorMessage, getApiErrorStatus } from '../../../shared/api/http'
import { useRoomRealtime } from '../hooks/use-room-realtime'
import { getRoom, reconnectRoom } from '../api/rooms.api'
import { JoinRoomPanel } from '../components/join-room-panel'
import { LobbyPanel } from '../components/lobby-panel'
import { isSessionMemberOfRoom, usePlayerSession } from '../../session/session.store'

export function RoomPage() {
  const { code } = useParams()
  const roomCode = code?.toUpperCase() ?? ''
  const queryClient = useQueryClient()
  const session = usePlayerSession()
  const clearRoom = usePlayerSession((state) => state.clearRoom)
  const isMember = isSessionMemberOfRoom(session, roomCode)
  const reconnectStarted = useRef(false)
  const [sessionProblem, setSessionProblem] = useState<{ code: string; message: string } | null>(null)

  const roomQuery = useQuery({
    queryKey: ['room', roomCode],
    queryFn: async () => {
      try {
        return await getRoom(roomCode)
      } catch (error) {
        const status = getApiErrorStatus(error)

        if (status === 401 || status === 404) {
          setSessionProblem({
            code: roomCode,
            message: status === 404
              ? 'Room ini sudah tidak tersedia atau sudah kedaluwarsa. Buat room baru atau minta host mengirim kode room yang masih aktif.'
              : 'Sesi pemain tidak lagi valid. Gabung kembali dengan kode room untuk membuat sesi baru.',
          })
          clearRoom()
        }

        throw error
      }
    },
    enabled: isMember && roomCode.length === 6,
    refetchInterval: (query) => (query.state.data?.status === 'waiting' ? 5_000 : false),
  })

  useAudioScene(roomQuery.data?.status === 'waiting' ? 'lobby' : null)

  useRoomRealtime(isMember ? roomCode : undefined, {
    onPlayerJoined: (joinedPlayerId) => {
      if (joinedPlayerId !== session.playerId) playSound('playerJoined')
    },
    onPlayerLeft: (leftPlayerId) => {
      if (leftPlayerId !== session.playerId) playSound('playerLeft')
    },
  })

  useEffect(() => {
    if (!isMember || reconnectStarted.current) {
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
          setSessionProblem({
            code: roomCode,
            message: status === 404
              ? 'Room ini sudah tidak tersedia atau sudah kedaluwarsa. Buat room baru atau minta host mengirim kode room yang masih aktif.'
              : 'Sesi pemain tidak lagi valid. Gabung kembali dengan kode room untuk membuat sesi baru.',
          })
          clearRoom()
        }
      })
  }, [clearRoom, isMember, queryClient, roomCode])


  if (sessionProblem?.code === roomCode && !isMember) {
    return (
      <div className="min-h-dvh bg-bg">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
          <EmptyState
            title="Room sudah tidak bisa dibuka"
            description={sessionProblem.message}
            backTo="/"
            backLabel="Ke beranda"
          />
        </main>
      </div>
    )
  }

  if (roomCode.length !== 6 || !isMember) {
    return <JoinRoomPanel code={roomCode} />
  }

  if (roomQuery.isPending) {
    return <LoadingScreen label="Membuka room…" />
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
            title="Room tidak bisa dibuka"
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

  const room = roomQuery.data

  if (room.status === 'playing') {
    return <Navigate to={`/rooms/${room.code}/game`} replace />
  }

  if (room.status === 'finished') {
    return <Navigate to={`/rooms/${room.code}/results`} replace />
  }

  if (!session.playerId) {
    return <EmptyState title="Sesi tidak ditemukan" description="Silakan gabung ulang ke room." backTo="/" />
  }

  return <LobbyPanel room={room} playerId={session.playerId} />
}
