import { createServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync } from 'node:fs'
import { Server } from 'socket.io'
import type {
  ClientToServerEvents,
  JoinAck,
  JoinPayload,
  MediaParticipant,
  MediaSessionResponse,
  ServerToClientEvents,
  SignalData,
  SignalPayload,
  SignalingErrorCode,
  SimpleAck,
  UpdateAck,
} from './protocol'

const PORT = Number(process.env.SIGNALING_PORT ?? 4000)
const HOST = process.env.SIGNALING_HOST ?? '0.0.0.0'
const BACKEND_API_URL = (process.env.BACKEND_API_URL ?? 'http://localhost:8000/api').replace(/\/$/, '')
const CORS_ORIGINS = (process.env.SIGNALING_CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const SSL_CERT_PATH = process.env.SIGNALING_SSL_CERT
const SSL_KEY_PATH = process.env.SIGNALING_SSL_KEY

interface SocketData {
  token: string
  roomCode: string
  session: MediaSessionResponse
}

type IoServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>

interface StoredParticipant {
  socketId: string
  participant: MediaParticipant
}

const rooms = new Map<string, Map<number, StoredParticipant>>()

function roomChannel(roomCode: string): string {
  return `media:${roomCode}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJoinPayload(payload: unknown): JoinPayload | null {
  if (!isRecord(payload)) {
    return null
  }

  const { mic, cam } = payload

  if (typeof mic !== 'boolean' || typeof cam !== 'boolean') {
    return null
  }

  return { mic, cam }
}

function parseSignalData(value: unknown): SignalData | null {
  if (!isRecord(value)) {
    return null
  }

  const data: SignalData = {}

  if (value.description !== undefined) {
    const description = value.description

    if (
      !isRecord(description) ||
      (description.type !== 'offer' && description.type !== 'answer') ||
      typeof description.sdp !== 'string' ||
      description.sdp.length === 0 ||
      description.sdp.length > 200_000
    ) {
      return null
    }

    data.description = { type: description.type, sdp: description.sdp }
  }

  if (value.candidate !== undefined) {
    const candidate = value.candidate

    if (
      !isRecord(candidate) ||
      typeof candidate.candidate !== 'string' ||
      candidate.candidate.length > 2_000 ||
      (candidate.sdpMid !== undefined &&
        candidate.sdpMid !== null &&
        typeof candidate.sdpMid !== 'string') ||
      (candidate.sdpMLineIndex !== undefined &&
        candidate.sdpMLineIndex !== null &&
        typeof candidate.sdpMLineIndex !== 'number') ||
      (candidate.usernameFragment !== undefined &&
        candidate.usernameFragment !== null &&
        typeof candidate.usernameFragment !== 'string')
    ) {
      return null
    }

    data.candidate = {
      candidate: candidate.candidate,
      sdpMid: typeof candidate.sdpMid === 'string' ? candidate.sdpMid : null,
      sdpMLineIndex: typeof candidate.sdpMLineIndex === 'number' ? candidate.sdpMLineIndex : null,
      usernameFragment:
        typeof candidate.usernameFragment === 'string' ? candidate.usernameFragment : null,
    }
  }

  if (data.description === undefined && data.candidate === undefined) {
    return null
  }

  return data
}

async function fetchMediaSession(
  token: string,
  roomCode: string,
): Promise<MediaSessionResponse | null> {
  try {
    const response = await fetch(
      `${BACKEND_API_URL}/rooms/${encodeURIComponent(roomCode)}/media-session`,
      {
        headers: {
          Accept: 'application/json',
          'X-Player-Token': token,
        },
        signal: AbortSignal.timeout(5_000),
      },
    )

    if (!response.ok) {
      return null
    }

    const body: unknown = await response.json()

    if (!isRecord(body) || !isRecord(body.data)) {
      return null
    }

    return body.data as unknown as MediaSessionResponse
  } catch (error) {
    console.error('[signaling] Gagal memverifikasi sesi pemain:', error)
    return null
  }
}

function roomParticipants(roomCode: string): Map<number, StoredParticipant> {
  let room = rooms.get(roomCode)

  if (!room) {
    room = new Map()
    rooms.set(roomCode, room)
  }

  return room
}

const httpServer =
  SSL_CERT_PATH && SSL_KEY_PATH
    ? createHttpsServer({
        cert: readFileSync(SSL_CERT_PATH),
        key: readFileSync(SSL_KEY_PATH),
      })
    : createServer()

const io: IoServer = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGINS,
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 300_000,
})

io.use(async (socket, next) => {
  const auth = socket.handshake.auth as { token?: unknown; roomCode?: unknown }
  const token = auth.token
  const roomCode = typeof auth.roomCode === 'string' ? auth.roomCode.toUpperCase() : ''

  if (typeof token !== 'string' || token.length === 0 || !/^[A-Z0-9]{6}$/.test(roomCode)) {
    next(new Error('UNAUTHORIZED'))
    return
  }

  const session = await fetchMediaSession(token, roomCode)

  if (session === null) {
    next(new Error('UNAUTHORIZED'))
    return
  }

  socket.data.token = token
  socket.data.roomCode = roomCode
  socket.data.session = session
  next()
})

function broadcastParticipantLeft(roomCode: string, playerId: number): void {
  io.to(roomChannel(roomCode)).emit('media:participant-left', { playerId })
}

function removeParticipant(
  roomCode: string,
  playerId: number,
  expectedSocketId?: string,
): MediaParticipant | null {
  const room = rooms.get(roomCode)

  if (!room) {
    return null
  }

  const stored = room.get(playerId)

  if (!stored) {
    return null
  }

  if (expectedSocketId !== undefined && stored.socketId !== expectedSocketId) {
    return null
  }

  room.delete(playerId)

  if (room.size === 0) {
    rooms.delete(roomCode)
  }

  broadcastParticipantLeft(roomCode, playerId)

  return stored.participant
}

io.on('connection', (socket) => {
  const { roomCode } = socket.data
  const channel = roomChannel(roomCode)

  void socket.join(channel)

  socket.emit('media:snapshot', {
    participants: [...(rooms.get(roomCode)?.values() ?? [])].map((entry) => entry.participant),
  })

  socket.on('media:join', async (rawPayload, ack) => {
    if (typeof ack !== 'function') {
      return
    }

    const payload = parseJoinPayload(rawPayload)

    if (payload === null || (!payload.mic && !payload.cam)) {
      const response: JoinAck = { ok: false, error: 'INVALID_PAYLOAD' }
      ack(response)
      return
    }

    const session = await fetchMediaSession(socket.data.token, roomCode)

    if (session === null) {
      const response: JoinAck = { ok: false, error: 'UNAUTHORIZED' }
      ack(response)
      return
    }

    if (session.player.id !== socket.data.session.player.id) {
      const response: JoinAck = { ok: false, error: 'UNAUTHORIZED' }
      ack(response)
      return
    }

    if (!session.allowed) {
      const response: JoinAck = {
        ok: false,
        error: 'MEDIA_NOT_ALLOWED',
        reason: session.reason ?? undefined,
      }
      ack(response)
      return
    }

    socket.data.session = session

    const room = roomParticipants(roomCode)
    const existing = room.get(session.player.id)

    if (existing) {
      const oldSocket = io.sockets.sockets.get(existing.socketId)

      if (existing.socketId !== socket.id) {
        oldSocket?.emit('media:force-leave', { reason: 'REPLACED' })
      }

      removeParticipant(roomCode, session.player.id)
    }

    const participant: MediaParticipant = {
      playerId: session.player.id,
      nickname: session.player.nickname,
      avatar: session.player.avatar,
      mic: payload.mic,
      cam: payload.cam,
    }

    const activeRoom = roomParticipants(roomCode)
    const peers = [...activeRoom.values()].map((entry) => entry.participant)

    activeRoom.set(participant.playerId, { socketId: socket.id, participant })

    socket.to(channel).emit('media:participant-joined', { participant })

    const response: JoinAck = { ok: true, self: participant, peers }
    ack(response)
  })

  socket.on('media:update', async (rawPayload, ack) => {
    if (typeof ack !== 'function') {
      return
    }

    const payload = parseJoinPayload(rawPayload)

    if (payload === null) {
      const response: UpdateAck = { ok: false, error: 'INVALID_PAYLOAD' }
      ack(response)
      return
    }

    const room = rooms.get(roomCode)
    const stored = room?.get(socket.data.session.player.id)

    if (!room || !stored || stored.socketId !== socket.id) {
      const response: UpdateAck = { ok: false, error: 'INVALID_STATE' }
      ack(response)
      return
    }

    if (!payload.mic && !payload.cam) {
      removeParticipant(roomCode, socket.data.session.player.id, socket.id)
      const response: UpdateAck = { ok: false, error: 'INVALID_PAYLOAD' }
      ack(response)
      return
    }

    const session = await fetchMediaSession(socket.data.token, roomCode)

    if (session === null) {
      removeParticipant(roomCode, socket.data.session.player.id, socket.id)
      const response: UpdateAck = { ok: false, error: 'UNAUTHORIZED' }
      ack(response)
      return
    }

    if (!session.allowed) {
      removeParticipant(roomCode, socket.data.session.player.id, socket.id)
      const response: UpdateAck = {
        ok: false,
        error: 'MEDIA_NOT_ALLOWED',
        reason: session.reason ?? undefined,
      }
      ack(response)
      return
    }

    socket.data.session = session

    const participant: MediaParticipant = {
      playerId: session.player.id,
      nickname: session.player.nickname,
      avatar: session.player.avatar,
      mic: payload.mic,
      cam: payload.cam,
    }

    stored.participant = participant
    socket.to(channel).emit('media:participant-updated', { participant })

    const response: UpdateAck = { ok: true, participant }
    ack(response)
  })

  socket.on('media:leave', (ack) => {
    removeParticipant(roomCode, socket.data.session.player.id, socket.id)

    if (typeof ack === 'function') {
      const response: SimpleAck = { ok: true }
      ack(response)
    }
  })

  socket.on('media:signal', (rawPayload: SignalPayload, ack) => {
    const fail = (error: SignalingErrorCode, reason?: string) => {
      if (typeof ack === 'function') {
        ack({ ok: false, error, reason })
      }
    }

    if (!isRecord(rawPayload) || typeof rawPayload.toPlayerId !== 'number') {
      fail('INVALID_PAYLOAD')
      return
    }

    const data = parseSignalData(rawPayload.data)

    if (data === null) {
      fail('INVALID_PAYLOAD')
      return
    }

    const room = rooms.get(roomCode)
    const sender = room?.get(socket.data.session.player.id)

    if (!room || !sender || sender.socketId !== socket.id) {
      fail('INVALID_STATE')
      return
    }

    const target = room.get(rawPayload.toPlayerId)

    if (!target) {
      fail('PEER_NOT_FOUND')
      return
    }

    const targetSocket = io.sockets.sockets.get(target.socketId)

    if (!targetSocket) {
      fail('PEER_NOT_FOUND')
      return
    }

    targetSocket.emit('media:signal', { from: sender.participant, data })

    if (typeof ack === 'function') {
      ack({ ok: true })
    }
  })

  socket.on('disconnect', () => {
    removeParticipant(roomCode, socket.data.session.player.id, socket.id)
  })
})

httpServer.listen(PORT, HOST, () => {
  const scheme = SSL_CERT_PATH && SSL_KEY_PATH ? 'https' : 'http'
  console.log(`[signaling] WebRTC signaling server berjalan di ${scheme}://${HOST}:${PORT}`)
})

process.on('SIGINT', () => {
  io.close(() => process.exit(0))
})

process.on('SIGTERM', () => {
  io.close(() => process.exit(0))
})
