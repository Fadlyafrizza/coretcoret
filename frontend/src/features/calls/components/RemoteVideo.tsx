import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Video, VideoOff } from 'lucide-react'
import { Avatar } from '../../../shared/components/avatar'
import { cn } from '../../../shared/lib/cn'
import type { RemotePeerView } from '../types/webrtc'

interface RemoteVideoProps {
  peer: RemotePeerView
  playNonce: number
  onBlockedChange: (playerId: number, blocked: boolean) => void
}

export function RemoteVideo({ peer, playNonce, onBlockedChange }: RemoteVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [blocked, setBlocked] = useState(false)
  const blockedRef = useRef(false)

  const reportBlocked = useCallback(
    (value: boolean) => {
      if (blockedRef.current === value) {
        return
      }

      blockedRef.current = value
      setBlocked(value)
      onBlockedChange(peer.playerId, value)
    },
    [onBlockedChange, peer.playerId],
  )

  useEffect(() => {
    const video = videoRef.current

    if (!video) {
      return
    }

    if (video.srcObject !== peer.stream) {
      video.srcObject = peer.stream
    }

    if (!peer.stream) {
      return
    }

    void video
      .play()
      .then(() => reportBlocked(false))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          reportBlocked(true)
          return
        }

        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }

        console.warn('[webrtc] Video pemain lain gagal diputar:', error)
      })

    return () => {
      video.srcObject = null
    }
  }, [peer.stream, reportBlocked])

  useEffect(() => {
    if (playNonce === 0 || !peer.stream) {
      return
    }

    const video = videoRef.current

    if (!video) {
      return
    }

    void video
      .play()
      .then(() => reportBlocked(false))
      .catch(() => reportBlocked(true))
  }, [playNonce, peer.stream, reportBlocked])

  const showVideo = peer.cam && peer.stream !== null
  const stateLabel =
    peer.connectionState === 'connected'
      ? 'Terhubung'
      : peer.connectionState === 'failed'
        ? 'Gagal'
        : peer.connectionState === 'disconnected'
          ? 'Terputus'
          : peer.connectionState === 'inactive'
            ? 'Menunggu'
            : 'Menghubungkan…'
  const stateClass =
    peer.connectionState === 'connected'
      ? 'bg-success'
      : peer.connectionState === 'failed' || peer.connectionState === 'disconnected'
        ? 'bg-danger'
        : 'bg-accent animate-pulse-soft'

  return (
    <div
      className={cn(
        'relative aspect-video overflow-hidden rounded-xl border border-line bg-surface-2',
        blocked && peer.stream && 'ring-1 ring-accent',
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className={cn(
          'size-full object-cover',
          !showVideo && 'pointer-events-none absolute left-0 top-0 size-px opacity-0',
        )}
        aria-label={`Video ${peer.nickname}`}
      />

      {!showVideo && (
        <div className="absolute inset-0 grid place-items-center gap-1 p-2 text-center">
          <Avatar name={peer.nickname} emoji={peer.avatar} size="md" />
          <span className="text-[0.6rem] font-semibold text-muted">
            {peer.stream ? 'Kamera mati' : 'Menyiapkan koneksi…'}
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-5 text-white">
        <span className="flex min-w-0 items-center gap-1">
          <span
            className={cn('size-1.5 shrink-0 rounded-full', stateClass)}
            title={stateLabel}
            aria-label={stateLabel}
          />
          <span className="truncate text-[0.65rem] font-bold">{peer.nickname}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <span title={peer.mic ? 'Mic aktif' : 'Mic mati'} aria-label={peer.mic ? 'Mic aktif' : 'Mic mati'}>
            {peer.mic ? <Mic className="size-3" /> : <MicOff className="size-3 text-danger" />}
          </span>
          <span title={peer.cam ? 'Kamera aktif' : 'Kamera mati'} aria-label={peer.cam ? 'Kamera aktif' : 'Kamera mati'}>
            {peer.cam ? <Video className="size-3" /> : <VideoOff className="size-3 text-danger" />}
          </span>
        </span>
      </div>
    </div>
  )
}
