import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { PlayerSession } from '../../shared/api/types'

interface PlayerSessionState {
  playerToken: string | null
  roomCode: string | null
  playerId: number | null
  nickname: string | null
  avatar: string | null
  saveSession: (session: PlayerSession) => void
  clearRoom: () => void
  clearSession: () => void
}

export const usePlayerSession = create<PlayerSessionState>()(
  persist(
    (set) => ({
      playerToken: null,
      roomCode: null,
      playerId: null,
      nickname: null,
      avatar: null,
      saveSession: (session) =>
        set({
          playerToken: session.session_token,
          roomCode: session.room.code,
          playerId: session.player.id,
          nickname: session.player.nickname,
          avatar: session.player.avatar,
        }),
      clearRoom: () =>
        set({
          playerToken: null,
          roomCode: null,
          playerId: null,
        }),
      clearSession: () =>
        set({
          playerToken: null,
          roomCode: null,
          playerId: null,
          nickname: null,
          avatar: null,
        }),
    }),
    {
      name: 'coretyuk-player-session',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ playerToken, roomCode, playerId, nickname, avatar }) => ({
        playerToken,
        roomCode,
        playerId,
        nickname,
        avatar,
      }),
    },
  ),
)

export function isSessionMemberOfRoom(
  session: Pick<PlayerSessionState, 'playerToken' | 'roomCode' | 'playerId'>,
  roomCode: string | undefined,
): boolean {
  return Boolean(
    session.playerToken &&
      session.playerId &&
      roomCode &&
      session.roomCode?.toUpperCase() === roomCode.toUpperCase(),
  )
}
