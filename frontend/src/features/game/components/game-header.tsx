import { LogOut, Users } from 'lucide-react'
import type { Room, RoundState } from '../../../shared/api/types'
import { Logo } from '../../../shared/components/logo'
import { ThemeSwitcher } from '../../../shared/components/theme-switcher'
import { TimerRing } from '../../../shared/components/timer-ring'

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
  const timerTarget = isDrawing
    ? round?.drawing_ends_at
    : isJudging
      ? round?.judging_ends_at
      : null
  const timerTotal = isDrawing ? room.draw_time : room.judge_time
  const phaseLabel = isDrawing ? 'Menggambar' : isJudging ? 'Menilai' : 'Istirahat'

  return (
    <header className="sticky top-0 z-30 border-b border-on-bg/10 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
        <Logo compact to="" />

        <div className="min-w-0">
          <p className="truncate text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-on-bg-muted">
            Room <span className="font-mono tracking-[0.18em] text-accent">{room.code}</span>
          </p>
          <p className="truncate text-xs font-bold text-on-bg sm:text-sm">
            Ronde {round?.round_number ?? room.current_round}
            <span className="text-on-bg-muted"> / {room.total_rounds}</span>
          </p>
        </div>

        {round?.theme && (
          <span className="chip ml-2 hidden max-w-[240px] border-on-bg/20 text-on-bg lg:inline-flex">
            <span className="truncate">{round.theme.title}</span>
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 rounded-full bg-surface py-1 pl-2.5 pr-1 text-ink shadow-sm">
            <span className="hidden text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-muted sm:block">
              {phaseLabel}
            </span>
            <TimerRing target={timerTarget} total={timerTotal} size={42} />
          </div>

          <span className="chip hidden border-on-bg/20 text-on-bg-muted md:inline-flex">
            <Users className="size-3.5" />
            {connectedCount}/{room.max_players}
          </span>

          <ThemeSwitcher />

          <button
            type="button"
            className="btn btn-ghost btn-icon size-10 border border-on-bg/20"
            onClick={onLeave}
            aria-label="Keluar dari game"
            title="Keluar dari game"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </header>
  )
}
