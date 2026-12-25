export interface MediaParticipant {
  playerId: number
  nickname: string
  avatar: string | null
  mic: boolean
  cam: boolean
}

export interface MediaPreferences {
  mic: boolean
  cam: boolean
}

export interface IceServerConfig {
  urls: string | string[]
  username?: string
  credential?: string
}

export interface MediaSessionData {
  player: {
    id: number
    nickname: string
    avatar: string | null
  }
  room: {
    code: string
    status: 'waiting' | 'playing' | 'finished'
    allow_call_during_drawing: boolean
  }
  phase: string | null
  allowed: boolean
  reason: string | null
  ice_servers: IceServerConfig[]
}

export interface JoinPayload {
  mic: boolean
  cam: boolean
}

export type SignalingErrorCode =
  | 'INVALID_PAYLOAD'
  | 'UNAUTHORIZED'
  | 'MEDIA_NOT_ALLOWED'
  | 'INVALID_STATE'
  | 'PEER_NOT_FOUND'

export type JoinAck =
  | { ok: true; self: MediaParticipant; peers: MediaParticipant[] }
  | { ok: false; error: SignalingErrorCode; reason?: string }

export type UpdateAck =
  | { ok: true; participant: MediaParticipant }
  | { ok: false; error: SignalingErrorCode; reason?: string }

export type SimpleAck =
  | { ok: true }
  | { ok: false; error: SignalingErrorCode; reason?: string }

export interface DescriptionPayload {
  type: 'offer' | 'answer'
  sdp: string
}

export interface IceCandidatePayload {
  candidate: string
  sdpMid?: string | null
  sdpMLineIndex?: number | null
  usernameFragment?: string | null
}

export interface SignalData {
  description?: DescriptionPayload
  candidate?: IceCandidatePayload
}

export interface SignalPayload {
  toPlayerId: number
  data: SignalData
}

export interface ServerToClientEvents {
  'media:snapshot': (payload: { participants: MediaParticipant[] }) => void
  'media:participant-joined': (payload: { participant: MediaParticipant }) => void
  'media:participant-updated': (payload: { participant: MediaParticipant }) => void
  'media:participant-left': (payload: { playerId: number }) => void
  'media:signal': (payload: { from: MediaParticipant; data: SignalData }) => void
  'media:force-leave': (payload: { reason: string }) => void
}

export interface ClientToServerEvents {
  'media:join': (payload: JoinPayload, ack: (response: JoinAck) => void) => void
  'media:update': (payload: JoinPayload, ack: (response: UpdateAck) => void) => void
  'media:leave': (ack?: (response: SimpleAck) => void) => void
  'media:signal': (payload: SignalPayload, ack?: (response: SimpleAck) => void) => void
}

export type SignalingStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error'

export type MediaLifecycle = 'off' | 'requesting' | 'on' | 'error'

export type PeerConnectionStatus = RTCPeerConnectionState | 'inactive'

export interface RemotePeerView {
  playerId: number
  nickname: string
  avatar: string | null
  mic: boolean
  cam: boolean
  stream: MediaStream | null
  connectionState: PeerConnectionStatus
}

export interface MediaNotice {
  id: number
  message: string
}

export interface LocalTracks {
  stream: MediaStream | null
  audio: MediaStreamTrack | null
  video: MediaStreamTrack | null
}
