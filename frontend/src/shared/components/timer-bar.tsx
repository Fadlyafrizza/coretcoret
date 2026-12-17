import { useCountdown } from '../hooks/use-countdown'
import { formatClock } from '../lib/format'
import { cn } from '../lib/cn'

interface TimerBarProps {
  target: string | null | undefined
  total: number
  className?: string
}

export function TimerBar({ target, total, className }: TimerBarProps) {
  const countdown = useCountdown(target, total)
  const urgent = Boolean(target) && countdown.seconds <= 10
  const progress = target ? Math.min(Math.max(countdown.progress, 0), 1) : 0

  return (
    <div
      className={cn('flex w-full items-center gap-3', className)}
      role="timer"
      aria-label={
        target ? `Sisa waktu ${formatClock(countdown.seconds)}` : 'Timer belum berjalan'
      }
    >
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-300 ease-linear',
            urgent ? 'bg-danger' : 'bg-accent',
          )}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <span
        className={cn(
          'min-w-12 text-right font-display text-sm font-extrabold tabular-nums',
          urgent ? 'text-danger' : 'text-ink',
        )}
      >
        {target ? formatClock(countdown.seconds) : '—'}
      </span>
    </div>
  )
}
