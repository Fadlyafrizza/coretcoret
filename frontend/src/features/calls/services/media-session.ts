import { fetchMediaSession } from '../api/calls.api'
import type {
  IceServerConfig,
  JoinAck,
  LocalTracks,
  MediaLifecycle,
  MediaNotice,
  MediaParticipant,
  MediaPreferences,
  RemotePeerView,
  SignalData,
  SignalingStatus,
} from '../types/webrtc'
import { stopTrack, stopTracks } from '../utils/mediaCleanup'
import {
  acquireAudioTrack,
  acquireVideoTrack,
  describeMediaError,
} from './mediaDevices'
import { PeerConnectionHandle } from './peerConnection'
import {
  createSignalingSocket,
  joinMedia,
  leaveMedia as leaveSignaling,
  sendSignal,
  updateMedia,
  type SignalingSocket,
} from './signaling'

export interface MediaSessionCallbacks {
  onSignalingStatus: (status: SignalingStatus) => void
  onMediaState: (state: MediaLifecycle) => void
  onDesired: (preferences: MediaPreferences) => void
  onActive: (preferences: MediaPreferences) => void
  onLocalTracks: (tracks: LocalTracks) => void
  onParticipants: (participants: Record<number, MediaParticipant>) => void
  onPeers: (peers: Record<number, RemotePeerView>) => void
  onError: (message: string | null) => void
  onNotice: (notice: Omit<MediaNotice, 'id'>) => void
}

export interface MediaSessionOptions {
  roomCode: string
  token: string
  self: {
    id: number
    nickname: string
    avatar: string | null
  }
  initialAllowed: boolean
  callbacks: MediaSessionCallbacks
}

interface ConnectionEntry {
  handle: PeerConnectionHandle
  stream: MediaStream | null
  signalQueue: Promise<void>
  polite: boolean
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export class MediaSessionEngine {
  private readonly roomCode: string
  private readonly token: string
  private readonly self: MediaSessionOptions['self']
  private readonly callbacks: MediaSessionCallbacks

  private socket: SignalingSocket | null = null
  private destroyed = false
  private allowed: boolean
  private joined = false

  private desired: MediaPreferences = { mic: false, cam: false }
  private active: MediaPreferences = { mic: false, cam: false }

  private participants = new Map<number, MediaParticipant>()
  private connections = new Map<number, ConnectionEntry>()
  private pendingConnections = new Map<number, Promise<ConnectionEntry | null>>()

  private localStream: MediaStream | null = null
  private audioTrack: MediaStreamTrack | null = null
  private videoTrack: MediaStreamTrack | null = null

  private iceServersPromise: Promise<IceServerConfig[]> | null = null
  private operationQueue: Promise<void> = Promise.resolve()
  private connectionErrorShown = false

  constructor(options: MediaSessionOptions) {
    this.roomCode = options.roomCode
    this.token = options.token
    this.self = options.self
    this.allowed = options.initialAllowed
    this.callbacks = options.callbacks
  }

  start(): void {
    if (this.destroyed) {
      return
    }

    this.callbacks.onSignalingStatus('connecting')
    this.callbacks.onMediaState('off')
    this.callbacks.onDesired({ ...this.desired })
    this.callbacks.onActive({ ...this.active })
    this.callbacks.onLocalTracks({ stream: null, audio: null, video: null })
    this.callbacks.onParticipants({})
    this.callbacks.onPeers({})
    this.callbacks.onError(null)

    const socket = createSignalingSocket(this.token, this.roomCode)
    this.socket = socket

    socket.on('connect', () => {
      if (this.destroyed) {
        return
      }

      if (this.connectionErrorShown) {
        this.connectionErrorShown = false
        this.callbacks.onError(null)
      }
      this.callbacks.onSignalingStatus('connected')

      if (this.allowed && (this.desired.mic || this.desired.cam)) {
        this.enqueue(() => this.applyDesired())
      }
    })

    socket.on('disconnect', () => {
      if (this.destroyed) {
        return
      }

      this.handleSocketDisconnect()
      this.callbacks.onSignalingStatus('disconnected')
    })

    socket.on('connect_error', (error) => {
      if (this.destroyed) {
        return
      }

      console.warn('[signaling] Koneksi gagal:', error.message)

      if (error.message === 'UNAUTHORIZED') {
        this.callbacks.onSignalingStatus('error')
        this.callbacks.onError('Sesi media tidak valid. Muat ulang halaman lalu coba lagi.')
        socket.disconnect()
        return
      }

      this.callbacks.onSignalingStatus('error')

      if (!this.connectionErrorShown) {
        this.connectionErrorShown = true
        this.callbacks.onError(
          'Tidak bisa terhubung ke server panggilan. Pastikan server signaling berjalan.',
        )
      }
    })

    socket.on('media:snapshot', ({ participants }) => {
      if (this.destroyed) {
        return
      }

      this.participants.clear()

      for (const participant of participants) {
        if (participant.playerId !== this.self.id) {
          this.participants.set(participant.playerId, participant)
        }
      }

      this.emitParticipants()
    })

    socket.on('media:participant-joined', ({ participant }) => {
      if (this.destroyed || participant.playerId === this.self.id) {
        return
      }

      this.participants.set(participant.playerId, participant)
      this.emitParticipants()
      this.callbacks.onNotice({ message: this.describeMedia(participant) })
    })

    socket.on('media:participant-updated', ({ participant }) => {
      if (this.destroyed) {
        return
      }

      if (participant.playerId === this.self.id) {
        return
      }

      this.participants.set(participant.playerId, participant)
      this.emitParticipants()
      this.notifyPeers()
    })

    socket.on('media:participant-left', ({ playerId }) => {
      if (this.destroyed) {
        return
      }

      this.participants.delete(playerId)
      this.closeConnection(playerId)
      this.emitParticipants()
    })

    socket.on('media:signal', ({ from, data }) => {
      if (this.destroyed) {
        return
      }

      if (from.playerId === this.self.id) {
        return
      }

      this.participants.set(from.playerId, from)
      this.emitParticipants()
      void this.handleIncomingSignal(from, data)
    })

    socket.on('media:force-leave', ({ reason }) => {
      if (this.destroyed) {
        return
      }

      console.warn('[signaling] Media dipaksa keluar:', reason)
      this.callbacks.onError(
        'Media ditutup karena sesi yang sama aktif di tab atau perangkat lain.',
      )
      this.desired = { mic: false, cam: false }
      this.callbacks.onDesired({ ...this.desired })
      this.enqueue(() => this.teardownMedia(true))
    })
  }

  private describeMedia(participant: MediaParticipant): string {
    if (participant.mic && participant.cam) {
      return `${participant.nickname} menyalakan kamera & mic.`
    }

    if (participant.cam) {
      return `${participant.nickname} menyalakan kamera.`
    }

    return `${participant.nickname} menyalakan mic.`
  }

  private enqueue(task: () => Promise<void>): void {
    this.operationQueue = this.operationQueue
      .then(task)
      .catch((error: unknown) => {
        console.error('[webrtc] Operasi media gagal:', error)
        this.callbacks.onError(errorMessage(error, 'Terjadi kesalahan pada media.'))
      })
  }

  setAllowed(allowed: boolean): void {
    const wasAllowed = this.allowed
    this.allowed = allowed

    if (this.destroyed) {
      return
    }

    if (!allowed) {
      this.enqueue(() => this.teardownMedia(true))
      return
    }

    if (!wasAllowed && allowed && (this.desired.mic || this.desired.cam)) {
      this.callbacks.onError(null)
      this.enqueue(() => this.applyDesired())
    }
  }

  toggleMic(): void {
    if (!this.allowed || this.destroyed) {
      return
    }

    this.desired = { ...this.desired, mic: !this.desired.mic }
    this.callbacks.onDesired({ ...this.desired })
    this.callbacks.onError(null)
    this.enqueue(() => this.applyDesired())
  }

  toggleCam(): void {
    if (!this.allowed || this.destroyed) {
      return
    }

    this.desired = { ...this.desired, cam: !this.desired.cam }
    this.callbacks.onDesired({ ...this.desired })
    this.callbacks.onError(null)
    this.enqueue(() => this.applyDesired())
  }

  stopAll(): void {
    if (this.destroyed) {
      return
    }

    this.desired = { mic: false, cam: false }
    this.callbacks.onDesired({ ...this.desired })
    this.callbacks.onError(null)
    this.enqueue(() => this.applyDesired())
  }

  private setActive(next: MediaPreferences): void {
    if (this.active.mic === next.mic && this.active.cam === next.cam) {
      return
    }

    this.active = { ...next }
    this.callbacks.onActive({ ...next })
  }

  private upsertParticipant(participant: MediaParticipant): void {
    this.participants.set(participant.playerId, participant)
  }

  private emitParticipants(): void {
    this.callbacks.onParticipants(Object.fromEntries(this.participants))
  }

  private notifyPeers(): void {
    const peers: Record<number, RemotePeerView> = {}

    for (const [playerId, participant] of this.participants) {
      if (playerId === this.self.id) {
        continue
      }

      const connection = this.connections.get(playerId)

      peers[playerId] = {
        ...participant,
        stream: connection?.stream ?? null,
        connectionState: connection?.handle.pc.connectionState ?? (this.joined ? 'new' : 'inactive'),
      }
    }

    this.callbacks.onPeers(peers)
  }

  private ensureLocalStream(): MediaStream {
    if (!this.localStream) {
      this.localStream = new MediaStream()
    }

    return this.localStream
  }

  private emitLocalTracks(): void {
    this.callbacks.onLocalTracks({
      stream: this.localStream,
      audio: this.audioTrack,
      video: this.videoTrack,
    })
  }

  private stopLocalTracks(): void {
    stopTrack(this.audioTrack)
    stopTrack(this.videoTrack)
    stopTracks(this.localStream)
    this.audioTrack = null
    this.videoTrack = null
    this.localStream = null
  }

  private loadIceServers(): Promise<IceServerConfig[]> {
    if (!this.iceServersPromise) {
      this.iceServersPromise = fetchMediaSession(this.roomCode)
        .then((session) => session.ice_servers)
        .catch((error: unknown) => {
          this.iceServersPromise = null
          throw error
        })
    }

    return this.iceServersPromise
  }

  private async applyDesired(): Promise<void> {
    if (this.destroyed || !this.allowed) {
      return
    }

    const target = { ...this.desired }
    const failures: string[] = []
    const newlyAcquired: MediaStreamTrack[] = []

    this.callbacks.onError(null)

    if (this.audioTrack) {
      this.audioTrack.enabled = target.mic
    }

    if (this.videoTrack) {
      this.videoTrack.enabled = target.cam
    }

    if (target.mic && !this.audioTrack) {
      this.callbacks.onMediaState('requesting')

      try {
        const track = await acquireAudioTrack()

        if (this.destroyed) {
          stopTrack(track)
          return
        }

        if (!this.allowed) {
          stopTrack(track)
          target.mic = false
          this.desired = { ...target }
          this.callbacks.onDesired({ ...this.desired })
          return
        }

        this.ensureLocalStream().addTrack(track)
        this.audioTrack = track
        newlyAcquired.push(track)
      } catch (error) {
        target.mic = false
        this.desired = { ...target }
        this.callbacks.onDesired({ ...this.desired })
        failures.push(describeMediaError(error, 'mic'))
      }
    }

    if (target.cam && !this.videoTrack) {
      this.callbacks.onMediaState('requesting')

      try {
        const track = await acquireVideoTrack()

        if (this.destroyed) {
          stopTrack(track)
          return
        }

        if (!this.allowed) {
          stopTrack(track)
          target.cam = false
          this.desired = { ...target }
          this.callbacks.onDesired({ ...this.desired })
          return
        }

        this.ensureLocalStream().addTrack(track)
        this.videoTrack = track
        newlyAcquired.push(track)
      } catch (error) {
        target.cam = false
        this.desired = { ...target }
        this.callbacks.onDesired({ ...this.desired })
        failures.push(describeMediaError(error, 'cam'))
      }
    }

    if (newlyAcquired.length > 0) {
      this.emitLocalTracks()
    }

    const active: MediaPreferences = {
      mic: target.mic && Boolean(this.audioTrack),
      cam: target.cam && Boolean(this.videoTrack),
    }

    if (this.audioTrack) {
      this.audioTrack.enabled = active.mic
    }

    if (this.videoTrack) {
      this.videoTrack.enabled = active.cam
    }

    if (failures.length > 0) {
      this.callbacks.onError(failures.join(' '))
    }

    if (!active.mic && !active.cam) {
      await this.teardownMedia(true)
      return
    }

    const socket = this.socket

    if (!socket || !socket.connected) {
      this.setActive(active)
      this.callbacks.onMediaState('on')
      return
    }

    if (!this.joined) {
      let response: JoinAck

      try {
        response = await joinMedia(socket, active)
      } catch (error) {
        this.callbacks.onError(errorMessage(error, 'Gagal bergabung ke sesi media.'))
        await this.failAndReset()
        return
      }

      if (this.destroyed) {
        return
      }

      if (!response.ok) {
        await this.handleMediaError(response.error, response.reason)
        return
      }

      this.joined = true
      this.upsertParticipant(response.self)
      this.emitParticipants()

      for (const peer of response.peers) {
        this.upsertParticipant(peer)
      }

      this.emitParticipants()

      const setupResults = await Promise.allSettled(
        response.peers.map(async (peer) => {
          const entry = await this.ensureConnection(peer, false)

          if (entry) {
            this.addAllLocalTracks(entry)
          }
        }),
      )

      for (const result of setupResults) {
        if (result.status === 'rejected') {
          console.error('[webrtc] Gagal menyiapkan peer:', result.reason)
        }
      }
    } else {
      try {
        const response = await updateMedia(socket, active)

        if (!response.ok) {
          await this.handleMediaError(response.error, response.reason)
          return
        }

        this.upsertParticipant(response.participant)
        this.emitParticipants()
      } catch (error) {
        this.callbacks.onError(errorMessage(error, 'Gagal memperbarui status media.'))
        await this.failAndReset()
        return
      }

      for (const track of newlyAcquired) {
        for (const entry of this.connections.values()) {
          this.addTrackToEntry(entry, track)
        }
      }
    }

    this.setActive(active)
    this.callbacks.onMediaState('on')
  }

  private async handleMediaError(error: string, reason?: string): Promise<void> {
    if (error === 'MEDIA_NOT_ALLOWED') {
      this.callbacks.onError(reason ?? 'Kamera & mic tidak tersedia di fase ini.')
    } else if (error === 'UNAUTHORIZED') {
      this.callbacks.onError('Sesi media tidak valid. Muat ulang halaman lalu coba lagi.')
    } else {
      this.callbacks.onError('Server panggilan menolak permintaan media.')
    }

    await this.failAndReset()
  }

  private async failAndReset(): Promise<void> {
    this.desired = { mic: false, cam: false }
    this.callbacks.onDesired({ ...this.desired })
    await this.teardownMedia(true)
  }

  private addAllLocalTracks(entry: ConnectionEntry): void {
    if (!this.localStream) {
      return
    }

    if (this.audioTrack) {
      this.addTrackToEntry(entry, this.audioTrack)
    }

    if (this.videoTrack) {
      this.addTrackToEntry(entry, this.videoTrack)
    }
  }

  private addTrackToEntry(entry: ConnectionEntry, track: MediaStreamTrack): void {
    if (!this.localStream) {
      return
    }

    entry.handle.addLocalTrack(track, this.localStream)
  }

  private ensureConnection(
    participant: MediaParticipant,
    polite: boolean,
  ): Promise<ConnectionEntry | null> {
    if (this.destroyed) {
      return Promise.resolve(null)
    }

    const existing = this.connections.get(participant.playerId)

    if (existing) {
      return Promise.resolve(existing)
    }

    const pending = this.pendingConnections.get(participant.playerId)

    if (pending) {
      return pending
    }

    const promise = (async (): Promise<ConnectionEntry | null> => {
      try {
        const iceServers = await this.loadIceServers()

        if (this.destroyed) {
          return null
        }

        const existingAfterLoad = this.connections.get(participant.playerId)

        if (existingAfterLoad) {
          return existingAfterLoad
        }

        const handle = new PeerConnectionHandle({
          polite,
          iceServers,
          onSignal: (data) => {
            this.sendPeerSignal(participant.playerId, data)
          },
          onTrack: (stream) => {
            const current = this.connections.get(participant.playerId)

            if (current) {
              current.stream = stream
              this.notifyPeers()
            }
          },
          onStateChange: () => {
            this.notifyPeers()
          },
          onError: (message) => {
            if (!this.destroyed) {
              this.callbacks.onError(message)
            }
          },
        })

        const entry: ConnectionEntry = {
          handle,
          stream: null,
          signalQueue: Promise.resolve(),
          polite,
        }

        this.connections.set(participant.playerId, entry)
        this.notifyPeers()

        return entry
      } catch (error) {
        console.error('[webrtc] Gagal membuat peer connection:', error)
        if (!this.destroyed) {
          this.callbacks.onError('Gagal mengambil konfigurasi koneksi media.')
        }
        return null
      } finally {
        this.pendingConnections.delete(participant.playerId)
      }
    })()

    this.pendingConnections.set(participant.playerId, promise)
    return promise
  }

  private sendPeerSignal(toPlayerId: number, data: SignalData): void {
    const socket = this.socket

    if (!socket || !socket.connected || this.destroyed) {
      return
    }

    void sendSignal(socket, toPlayerId, data)
      .then((response) => {
        if (!response.ok && response.error !== 'PEER_NOT_FOUND' && !this.destroyed) {
          this.callbacks.onError('Gagal mengirim sinyal media ke pemain lain.')
        }
      })
      .catch((error: unknown) => {
        if (!this.destroyed) {
          console.warn('[webrtc] Pengiriman sinyal gagal:', error)
        }
      })
  }

  private async handleIncomingSignal(
    from: MediaParticipant,
    data: SignalData,
  ): Promise<void> {
    const existing = this.connections.get(from.playerId)
    const entry = await this.ensureConnection(from, true)

    if (!entry || this.destroyed) {
      return
    }

    // Tunda penambahan track lokal pada offer pertama agar polite peer tidak
    // memicu penawaran tandingan sebelum selesai menjawab offer awal.
    const deferLocalTracks = !existing && data.description?.type === 'offer'

    if (!deferLocalTracks) {
      this.addAllLocalTracks(entry)
    }

    entry.signalQueue = entry.signalQueue
      .then(async () => {
        await entry.handle.handleSignal(data)

        if (deferLocalTracks && !this.destroyed) {
          const current = this.connections.get(from.playerId)

          if (current === entry) {
            this.addAllLocalTracks(entry)
          }
        }
      })
      .catch((error: unknown) => {
        console.error('[webrtc] Gagal memproses sinyal masuk:', error)
      })
  }

  private closeConnection(playerId: number): void {
    const entry = this.connections.get(playerId)

    if (!entry) {
      return
    }

    this.connections.delete(playerId)
    entry.handle.close()
    stopTracks(entry.stream)
    this.notifyPeers()
  }

  private closeAllConnections(): void {
    for (const playerId of [...this.connections.keys()]) {
      this.closeConnection(playerId)
    }

    this.pendingConnections.clear()
    this.callbacks.onPeers({})
  }

  private async teardownMedia(notifyServer: boolean): Promise<void> {
    const socket = this.socket

    if (notifyServer && this.joined && socket?.connected) {
      try {
        await leaveSignaling(socket)
      } catch (error) {
        console.warn('[webrtc] Gagal mengirim media:leave:', error)
      }
    }

    this.joined = false
    this.closeAllConnections()
    this.stopLocalTracks()
    this.participants.delete(this.self.id)
    this.emitParticipants()
    this.setActive({ mic: false, cam: false })
    this.callbacks.onLocalTracks({ stream: null, audio: null, video: null })
    this.callbacks.onMediaState('off')
  }

  private handleSocketDisconnect(): void {
    this.joined = false
    this.closeAllConnections()
    this.stopLocalTracks()
    this.participants.clear()
    this.emitParticipants()
    this.setActive({ mic: false, cam: false })
    this.callbacks.onLocalTracks({ stream: null, audio: null, video: null })
    this.callbacks.onMediaState('off')
  }

  destroy(): void {
    if (this.destroyed) {
      return
    }

    this.destroyed = true
    this.joined = false
    this.closeAllConnections()
    this.stopLocalTracks()

    const socket = this.socket

    if (socket) {
      socket.removeAllListeners()
      socket.disconnect()
      this.socket = null
    }
  }
}
