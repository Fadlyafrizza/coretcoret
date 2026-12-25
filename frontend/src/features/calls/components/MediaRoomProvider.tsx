import type { PropsWithChildren } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getRoom } from '../../rooms/api/rooms.api'
import { isSessionMemberOfRoom, usePlayerSession } from '../../session/session.store'
import { useWebRTC } from '../hooks/useWebRTC'
import { MediaRoomContext } from '../media-context'
import { resolveMediaAccess } from '../utils/media-access'
import { CallWindow } from './CallWindow'

function parseRoomCode(pathname: string): string | null {
  const match = pathname.match(/^\/rooms\/([A-Za-z0-9]{6})(?:\/|$)/)
  return match?.[1]?.toUpperCase() ?? null
}

export function MediaRoomProvider({ children }: PropsWithChildren) {
  const location = useLocation()
  const session = usePlayerSession()
  const roomCode = parseRoomCode(location.pathname)
  const isMember = Boolean(roomCode && isSessionMemberOfRoom(session, roomCode))
  const activeRoomCode = isMember ? roomCode : null

  const roomQuery = useQuery({
    queryKey: ['room', activeRoomCode],
    queryFn: () => getRoom(activeRoomCode ?? ''),
    enabled: Boolean(activeRoomCode) && activeRoomCode?.length === 6,
    refetchInterval: (query) => {
      const room = query.state.data

      if (!room) {
        return 5_000
      }

      if (room.status === 'playing') {
        return 3_000
      }

      if (room.status === 'waiting') {
        return 5_000
      }

      return false
    },
  })

  const access = resolveMediaAccess(roomQuery.data)
  const self =
    isMember && session.playerId !== null && session.nickname
      ? {
          id: session.playerId,
          nickname: session.nickname,
          avatar: session.avatar,
        }
      : null

  const controller = useWebRTC({
    roomCode: activeRoomCode,
    token: isMember ? session.playerToken : null,
    self,
    allowed: access.allowed,
    lockReason: access.lockReason,
  })

  const showDock = Boolean(activeRoomCode && roomQuery.data)

  return (
    <MediaRoomContext.Provider value={controller}>
      {children}
      {showDock && <CallWindow />}
    </MediaRoomContext.Provider>
  )
}
