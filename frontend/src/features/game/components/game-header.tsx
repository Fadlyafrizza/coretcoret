import { useEffect, useRef } from 'react'
import { LogOut, Users } from 'lucide-react'
import type { Room, RoundState } from '../../../shared/api/types'
import { SiteHeader } from '../../../shared/components/site-header'
import { ThemeSwitcher } from '../../../shared/components/theme-switcher'
import { AudioControl } from '../../../shared/audio/audio-control'
import { playSound } from '../../../shared/audio/audio.service'
import { TimerRing } from '../../../shared/components/timer-ring'
import { useCountdown } from '../../../shared/hooks/use-countdown'
import { roundPreparationSeconds } from '../../../shared/lib/round-timing'

interface GameHeaderProps {
  room: Room
  round: RoundState | null
  onLeave: () => void
}

export function GameHeader({ room, round, onLeave }: GameHeaderProps) {
  const players = room.players ?? []
  const connectedCount = players.filter((player) => player.is_connected).length
  const isDrawing = round?.phase === 'drawing'
  const isJudging = round?.phase === 'judging'
  // const allPlayersSubmitted = isDrawing && players.length > 0 && round.drawings_count >= players.length
  const preparation = useCountdown(round?.drawing_starts_at, roundPreparationSeconds)
  const isPreparing = isDrawing && Boolean(round?.drawing_starts_at) && !preparation.expired
  const timerTarget = isPreparing
    ? round?.drawing_starts_at
    : isDrawing
      ? round?.drawing_ends_at
      : isJudging
        ? round?.judging_ends_at
        : null
  const timerTotal = isPreparing
    ? roundPreparationSeconds
    : isDrawing
      ? room.draw_time
      : room.judge_time
  const phaseLabel = isPreparing
    ? 'Bersiap'
    : isDrawing
      ? 'Menggambar'
      : isJudging
        ? 'Menilai'
        : 'Istirahat'
  const soundTarget = isPreparing
    ? null
    : isDrawing
      ? round?.drawing_ends_at
      : isJudging
        ? round?.judging_ends_at
        : null
  const soundCountdown = useCountdown(soundTarget, timerTotal)
  const previousSoundTimer = useRef<{ target: string; seconds: number } | null>(null)

  useEffect(() => {
    if (!soundTarget) {
      previousSoundTimer.current = null
      return
    }

    const previous = previousSoundTimer.current
    if (!previous || previous.target !== soundTarget) {
      previousSoundTimer.current = { target: soundTarget, seconds: soundCountdown.seconds }
      return
    }

    if (previous.seconds !== soundCountdown.seconds) {
      if (soundCountdown.seconds > 0 && soundCountdown.seconds <= 5) {
        playSound('tick')
      }
      if (previous.seconds > 0 && soundCountdown.seconds === 0) {
        playSound('timeUp')
      }
      previousSoundTimer.current = { target: soundTarget, seconds: soundCountdown.seconds }
    }
  }, [soundCountdown.seconds, soundTarget])

  return (
    <SiteHeader
      variant="game"
      lead={(
        <div className="min-w-0">
          <p className="truncate text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-on-bg-muted">
            Room <span className="font-mono tracking-[0.18em] text-accent">{room.code}</span>
          </p>
          <p className="truncate text-xs font-bold text-on-bg sm:text-sm">
            Ronde {round?.round_number ?? room.current_round}
            <span className="text-on-bg-muted"> / {room.total_rounds}</span>
          </p>
        </div>
      )}
      right={(
        <>
          {!isDrawing && (
            <>
              <span className="block text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-on-bg sm:hidden">
                {phaseLabel}
              </span>
              <div className="block rounded-full bg-surface p-1 text-ink shadow-sm sm:hidden">
                <TimerRing target={timerTarget} total={timerTotal} size={42} />
              </div>
            </>
          )}

          {isDrawing && round?.theme && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 w-fit max-w-[min(65vw,24rem)] -translate-x-1/2 -translate-y-1/2">
              <p className="wrap-break-word text-center font-display text-2xl font-extrabold leading-tight text-accent sm:text-3xl">
                {round.theme.title}
              </p>
            </div>
          )}

          <span className="chip hidden border-on-bg/20 text-on-bg-muted md:inline-flex">
            <Users className="size-3.5" />
            {connectedCount}/{room.max_players}
          </span>

          <AudioControl />
          <ThemeSwitcher />

          <button
            type="button"
            className="btn btn-danger btn-icon size-10 border border-on-bg/20"
            onClick={onLeave}
            aria-label="Keluar dari game"
            title="Keluar dari game"
          >
            <LogOut className="size-4" />
          </button>
        </>
      )}
    />
  )
}
