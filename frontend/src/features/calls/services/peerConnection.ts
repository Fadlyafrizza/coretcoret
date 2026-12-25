import type { IceServerConfig, SignalData } from '../types/webrtc'
import { closePeerConnection } from '../utils/mediaCleanup'

export interface PeerConnectionCallbacks {
  polite: boolean
  iceServers: IceServerConfig[]
  onSignal: (data: SignalData) => void
  onTrack: (stream: MediaStream) => void
  onStateChange: (state: RTCPeerConnectionState) => void
  onError: (message: string) => void
}

function toRtcIceServers(servers: IceServerConfig[]): RTCIceServer[] {
  return servers.map((server) => ({
    urls: server.urls,
    ...(server.username ? { username: server.username } : {}),
    ...(server.credential ? { credential: server.credential } : {}),
  }))
}

export class PeerConnectionHandle {
  readonly pc: RTCPeerConnection
  readonly polite: boolean
  private makingOffer = false
  private ignoreOffer = false
  private pendingCandidates: RTCIceCandidateInit[] = []
  private closed = false
  private readonly callbacks: PeerConnectionCallbacks

  constructor(callbacks: PeerConnectionCallbacks) {
    this.callbacks = callbacks
    this.polite = callbacks.polite
    this.pc = new RTCPeerConnection({ iceServers: toRtcIceServers(callbacks.iceServers) })

    this.pc.onnegotiationneeded = () => {
      void this.negotiate()
    }

    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.callbacks.onSignal({
          candidate: {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
            usernameFragment: event.candidate.usernameFragment,
          },
        })
      }
    }

    this.pc.ontrack = (event) => {
      const stream = event.streams[0] ?? new MediaStream([event.track])
      this.callbacks.onTrack(stream)
    }

    this.pc.onconnectionstatechange = () => {
      this.callbacks.onStateChange(this.pc.connectionState)
    }

    this.pc.oniceconnectionstatechange = () => {
      if (this.pc.iceConnectionState === 'failed') {
        this.callbacks.onError('Koneksi media gagal. Coba matikan lalu nyalakan lagi kamera/mic.')
      }
    }
  }

  private async negotiate(): Promise<void> {
    if (this.closed || this.pc.signalingState === 'closed') {
      return
    }

    try {
      this.makingOffer = true
      await this.pc.setLocalDescription()
      this.emitLocalDescription()
    } catch (error) {
      if (!this.closed) {
        console.error('[webrtc] Gagal membuat penawaran SDP:', error)
        this.callbacks.onError('Gagal memulai negosiasi koneksi media.')
      }
    } finally {
      this.makingOffer = false
    }
  }

  private emitLocalDescription(): void {
    const description = this.pc.localDescription

    if (!description || (description.type !== 'offer' && description.type !== 'answer')) {
      return
    }

    this.callbacks.onSignal({
      description: { type: description.type, sdp: description.sdp },
    })
  }

  addLocalTrack(track: MediaStreamTrack, stream: MediaStream): void {
    if (this.closed) {
      return
    }

    const alreadyAdded = this.pc.getSenders().some((sender) => sender.track === track)

    if (!alreadyAdded) {
      this.pc.addTrack(track, stream)
    }
  }

  async handleSignal(data: SignalData): Promise<void> {
    if (this.closed || this.pc.signalingState === 'closed') {
      return
    }

    try {
      if (data.description) {
        const description = data.description as RTCSessionDescriptionInit
        const offerCollision =
          description.type === 'offer' &&
          (this.makingOffer || this.pc.signalingState !== 'stable')

        this.ignoreOffer = !this.polite && offerCollision

        if (this.ignoreOffer) {
          return
        }

        if (offerCollision) {
          await Promise.all([
            this.pc.setLocalDescription({ type: 'rollback' }),
            this.pc.setRemoteDescription(description),
          ])
        } else {
          await this.pc.setRemoteDescription(description)
        }

        await this.flushPendingCandidates()

        if (description.type === 'offer') {
          const answer = await this.pc.createAnswer()
          await this.pc.setLocalDescription(answer)
          this.emitLocalDescription()
        }
        return
      }

      if (data.candidate) {
        const candidate = data.candidate as RTCIceCandidateInit

        if (!this.pc.remoteDescription) {
          this.pendingCandidates.push(candidate)
          return
        }

        try {
          await this.pc.addIceCandidate(candidate)
        } catch (error) {
          if (!this.ignoreOffer) {
            throw error
          }
        }
      }
    } catch (error) {
      if (this.closed) {
        return
      }

      console.error('[webrtc] Gagal memproses sinyal:', error)
      this.callbacks.onError('Negosiasi koneksi media gagal. Coba nyalakan ulang media.')
    }
  }

  private async flushPendingCandidates(): Promise<void> {
    if (!this.pc.remoteDescription) {
      return
    }

    const queued = this.pendingCandidates
    this.pendingCandidates = []

    for (const candidate of queued) {
      try {
        await this.pc.addIceCandidate(candidate)
      } catch (error) {
        if (!this.ignoreOffer) {
          throw error
        }
      }
    }
  }

  close(): void {
    this.closed = true
    this.pendingCandidates = []
    closePeerConnection(this.pc)
  }
}
