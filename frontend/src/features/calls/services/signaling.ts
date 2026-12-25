import { io, type Socket } from 'socket.io-client'
import { env } from '../../../shared/config/env'
import type {
  ClientToServerEvents,
  JoinAck,
  JoinPayload,
  ServerToClientEvents,
  SignalData,
  SimpleAck,
  UpdateAck,
} from '../types/webrtc'

export type SignalingSocket = Socket<ServerToClientEvents, ClientToServerEvents>

const ACK_TIMEOUT_MS = 12_000

function withAck<T>(executor: (ack: (response: T) => void) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Waktu habis menunggu respons server panggilan.'))
    }, ACK_TIMEOUT_MS)

    try {
      executor((response) => {
        window.clearTimeout(timer)
        resolve(response)
      })
    } catch (error) {
      window.clearTimeout(timer)
      reject(error instanceof Error ? error : new Error('Gagal mengirim sinyal.'))
    }
  })
}

export function createSignalingSocket(token: string, roomCode: string): SignalingSocket {
  return io(env.VITE_SIGNALING_URL, {
    auth: { token, roomCode },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 5_000,
    timeout: 10_000,
  })
}

export function joinMedia(socket: SignalingSocket, payload: JoinPayload): Promise<JoinAck> {
  return withAck((ack) => socket.emit('media:join', payload, ack))
}

export function updateMedia(socket: SignalingSocket, payload: JoinPayload): Promise<UpdateAck> {
  return withAck((ack) => socket.emit('media:update', payload, ack))
}

export function leaveMedia(socket: SignalingSocket): Promise<SimpleAck> {
  return withAck((ack) => socket.emit('media:leave', ack))
}

export function sendSignal(
  socket: SignalingSocket,
  toPlayerId: number,
  data: SignalData,
): Promise<SimpleAck> {
  return withAck((ack) => socket.emit('media:signal', { toPlayerId, data }, ack))
}
