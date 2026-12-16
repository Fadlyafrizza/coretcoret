import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { env } from '../../../shared/config/env'
import { getEchoClient } from '../../../shared/realtime/echo'
import type { LiveCommentEvent } from '../../../shared/api/types'

const roomEvents = [
  '.PlayerJoined',
  '.PlayerLeft',
  '.RoundStarted',
  '.JudgingStarted',
  '.DrawingChanged',
  '.RatingSubmitted',
  '.RoundFinished',
] as const

export interface RoomRealtimeHandlers {
  onComment?: (comment: LiveCommentEvent) => void
}

export function useRoomRealtime(
  roomCode: string | undefined,
  handlers?: RoomRealtimeHandlers,
): void {
  const queryClient = useQueryClient()
  const handlersRef = useRef(handlers)

  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    if (!roomCode || !env.VITE_REVERB_APP_KEY) {
      return
    }

    const channelName = `room.${roomCode}`
    let channel

    try {
      channel = getEchoClient().channel(channelName)
    } catch {
      return
    }

    const refreshRoom = () => {
      void queryClient.invalidateQueries({ queryKey: ['room', roomCode] })
    }

    roomEvents.forEach((eventName) => channel.listen(eventName, refreshRoom))
    channel.listen('.CommentPosted', (payload: LiveCommentEvent) => {
      handlersRef.current?.onComment?.(payload)
    })

    return () => {
      getEchoClient().leave(channelName)
    }
  }, [queryClient, roomCode])
}
