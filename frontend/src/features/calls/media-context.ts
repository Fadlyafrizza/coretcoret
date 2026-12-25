import { createContext, useContext } from 'react'
import type { WebRTCController } from './hooks/useWebRTC'

export const MediaRoomContext = createContext<WebRTCController | null>(null)

export function useMediaRoom(): WebRTCController {
  const context = useContext(MediaRoomContext)

  if (!context) {
    throw new Error('useMediaRoom harus dipakai di dalam MediaRoomProvider.')
  }

  return context
}
