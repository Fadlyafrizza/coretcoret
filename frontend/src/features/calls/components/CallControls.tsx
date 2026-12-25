import { LoaderCircle, Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react'
import { cn } from '../../../shared/lib/cn'
import type { MediaPreferences } from '../types/webrtc'

interface CallControlsProps {
  active: MediaPreferences
  desired: MediaPreferences
  disabled: boolean
  requesting: boolean
  lockReason: string | null
  variant?: 'compact' | 'full'
  onToggleMic: () => void
  onToggleCam: () => void
  onStop: () => void
}

export function CallControls({
  active,
  desired,
  disabled,
  requesting,
  lockReason,
  variant = 'full',
  onToggleMic,
  onToggleCam,
  onStop,
}: CallControlsProps) {
  const busy = requesting
  const showStop = active.mic || active.cam || desired.mic || desired.cam
  const lockTitle = disabled ? (lockReason ?? 'Kamera & mic sedang tidak tersedia.') : null

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={cn('btn btn-icon size-8', active.mic ? 'btn-primary' : 'btn-secondary')}
          onClick={onToggleMic}
          disabled={disabled || busy}
          aria-pressed={active.mic}
          aria-label={active.mic ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
          title={lockTitle ?? (active.mic ? 'Matikan mikrofon' : 'Nyalakan mikrofon')}
        >
          {active.mic ? <Mic className="size-3.5" /> : <MicOff className="size-3.5" />}
        </button>
        <button
          type="button"
          className={cn('btn btn-icon size-8', active.cam ? 'btn-primary' : 'btn-secondary')}
          onClick={onToggleCam}
          disabled={disabled || busy}
          aria-pressed={active.cam}
          aria-label={active.cam ? 'Matikan kamera' : 'Nyalakan kamera'}
          title={lockTitle ?? (active.cam ? 'Matikan kamera' : 'Nyalakan kamera')}
        >
          {active.cam ? <Video className="size-3.5" /> : <VideoOff className="size-3.5" />}
        </button>
        {showStop && (
          <button
            type="button"
            className="btn btn-danger btn-icon size-8"
            onClick={onStop}
            aria-label="Matikan kamera & mikrofon"
            title="Matikan kamera & mikrofon"
          >
            <PhoneOff className="size-3.5" />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className={cn('btn btn-sm min-w-0 flex-1', active.mic ? 'btn-primary' : 'btn-secondary')}
        onClick={onToggleMic}
        disabled={disabled || busy}
        aria-pressed={active.mic}
        title={lockTitle ?? (active.mic ? 'Matikan mikrofon' : 'Nyalakan mikrofon')}
      >
        {busy ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : active.mic ? (
          <Mic className="size-3.5" />
        ) : (
          <MicOff className="size-3.5" />
        )}
        <span className="truncate">{active.mic ? 'Mic on' : 'Mic off'}</span>
      </button>
      <button
        type="button"
        className={cn('btn btn-sm min-w-0 flex-1', active.cam ? 'btn-primary' : 'btn-secondary')}
        onClick={onToggleCam}
        disabled={disabled || busy}
        aria-pressed={active.cam}
        title={lockTitle ?? (active.cam ? 'Matikan kamera' : 'Nyalakan kamera')}
      >
        {busy ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : active.cam ? (
          <Video className="size-3.5" />
        ) : (
          <VideoOff className="size-3.5" />
        )}
        <span className="truncate">{active.cam ? 'Kam on' : 'Kam off'}</span>
      </button>
      {showStop && (
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={onStop}
          aria-label="Matikan kamera & mikrofon"
          title="Matikan kamera & mikrofon"
        >
          <PhoneOff className="size-3.5" />
        </button>
      )}
    </div>
  )
}
