import { useEffect, useRef } from 'react'
import { Mic, MicOff } from 'lucide-react'
import { Avatar } from '../../../shared/components/avatar'

interface LocalVideoProps {
  stream: MediaStream | null
  videoEnabled: boolean
  micEnabled: boolean
  nickname: string
  avatar: string | null
}

export function LocalVideo({
  stream,
  videoEnabled,
  micEnabled,
  nickname,
  avatar,
}: LocalVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current

    if (!video || !stream || !videoEnabled) {
      return
    }

    if (video.srcObject !== stream) {
      video.srcObject = stream
    }

    void video.play().catch((error: unknown) => {
      console.warn('[webrtc] Pratinjau lokal tidak bisa diputar:', error)
    })

    return () => {
      if (video.srcObject === stream) {
        video.srcObject = null
      }
    }
  }, [stream, videoEnabled])

  return (
    <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-surface-2">
      {stream && videoEnabled ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="size-full scale-x-[-1] object-cover"
          aria-label={`Pratinjau kamera ${nickname}`}
        />
      ) : (
        <div className="grid size-full place-items-center">
          <Avatar name={nickname} emoji={avatar} size="md" />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-5 text-white">
        <span className="truncate text-[0.65rem] font-bold">Kamu</span>
        <span
          className="grid size-5 shrink-0 place-items-center rounded-full bg-black/55"
          title={micEnabled ? 'Mic aktif' : 'Mic mati'}
          aria-label={micEnabled ? 'Mic kamu aktif' : 'Mic kamu mati'}
        >
          {micEnabled ? <Mic className="size-3" /> : <MicOff className="size-3 text-danger" />}
        </span>
      </div>
    </div>
  )
}
