import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  LocalTracks,
  MediaLifecycle,
  MediaNotice,
  MediaParticipant,
  MediaPreferences,
  RemotePeerView,
  SignalingStatus,
} from '../types/webrtc'
import { MediaSessionEngine } from '../services/media-session'

export interface UseWebRTCOptions {
  roomCode: string | null
  token: string | null
  self: {
    id: number
    nickname: string
    avatar: string | null
  } | null
  allowed: boolean
  lockReason: string | null
}

export interface WebRTCController {
  signalingStatus: SignalingStatus
  mediaState: MediaLifecycle
  desired: MediaPreferences
  active: MediaPreferences
  localStream: MediaStream | null
  localAudioTrack: MediaStreamTrack | null
  localVideoTrack: MediaStreamTrack | null
  participants: Record<number, MediaParticipant>
  peers: Record<number, RemotePeerView>
  error: string | null
  notices: MediaNotice[]
  allowed: boolean
  lockReason: string | null
  toggleMic: () => void
  toggleCam: () => void
  stopAll: () => void
  dismissError: () => void
}

const EMPTY_PREFERENCES: MediaPreferences = { mic: false, cam: false }

const EMPTY_TRACKS: LocalTracks = { stream: null, audio: null, video: null }

export function useWebRTC({
  roomCode,
  token,
  self,
  allowed,
  lockReason,
}: UseWebRTCOptions): WebRTCController {
  const [signalingStatus, setSignalingStatus] = useState<SignalingStatus>('idle')
  const [mediaState, setMediaState] = useState<MediaLifecycle>('off')
  const [desired, setDesired] = useState<MediaPreferences>(EMPTY_PREFERENCES)
  const [active, setActive] = useState<MediaPreferences>(EMPTY_PREFERENCES)
  const [localTracks, setLocalTracks] = useState<LocalTracks>(EMPTY_TRACKS)
  const [participants, setParticipants] = useState<Record<number, MediaParticipant>>({})
  const [peers, setPeers] = useState<Record<number, RemotePeerView>>({})
  const [error, setError] = useState<string | null>(null)
  const [notices, setNotices] = useState<MediaNotice[]>([])

  const engineRef = useRef<MediaSessionEngine | null>(null)
  const noticeIdRef = useRef(0)
  const noticeTimersRef = useRef<Set<number>>(new Set())

  const pushNotice = useCallback((notice: Omit<MediaNotice, 'id'>) => {
    const message = notice.message.trim()

    if (!message) {
      return
    }

    const id = ++noticeIdRef.current
    setNotices((current) => [...current.slice(-2), { id, message }])

    const timer = window.setTimeout(() => {
      noticeTimersRef.current.delete(timer)
      setNotices((current) => current.filter((item) => item.id !== id))
    }, 4_200)

    noticeTimersRef.current.add(timer)
  }, [])

  useEffect(() => {
    const timers = noticeTimersRef.current

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const selfId = self?.id ?? null
  const selfNickname = self?.nickname ?? null
  const selfAvatar = self?.avatar ?? null

  useEffect(() => {
    if (!roomCode || !token || selfId === null || selfNickname === null) {
      return
    }

    const engine = new MediaSessionEngine({
      roomCode,
      token,
      self: {
        id: selfId,
        nickname: selfNickname,
        avatar: selfAvatar,
      },
      initialAllowed: allowed,
      callbacks: {
        onSignalingStatus: setSignalingStatus,
        onMediaState: setMediaState,
        onDesired: setDesired,
        onActive: setActive,
        onLocalTracks: setLocalTracks,
        onParticipants: setParticipants,
        onPeers: setPeers,
        onError: setError,
        onNotice: pushNotice,
      },
    })

    engineRef.current = engine
    engine.start()

    return () => {
      engine.destroy()
      if (engineRef.current === engine) {
        engineRef.current = null
      }
    }
    // `allowed` intentionally read on engine creation; subsequent changes go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, token, selfId, selfNickname, selfAvatar, pushNotice])

  useEffect(() => {
    engineRef.current?.setAllowed(allowed)
  }, [allowed, lockReason])

  const toggleMic = useCallback(() => {
    engineRef.current?.toggleMic()
  }, [])

  const toggleCam = useCallback(() => {
    engineRef.current?.toggleCam()
  }, [])

  const stopAll = useCallback(() => {
    engineRef.current?.stopAll()
  }, [])

  const dismissError = useCallback(() => {
    setError(null)
  }, [])

  return {
    signalingStatus,
    mediaState,
    desired,
    active,
    localStream: localTracks.stream,
    localAudioTrack: localTracks.audio,
    localVideoTrack: localTracks.video,
    participants,
    peers,
    error,
    notices,
    allowed,
    lockReason,
    toggleMic,
    toggleCam,
    stopAll,
    dismissError,
  }
}
