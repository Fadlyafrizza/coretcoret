import { useCountdown } from '../hooks/use-countdown'
import { formatClock } from '../lib/format'
import { cn } from '../lib/cn'

interface TimerRingProps {
  target: string | null | undefined
  total: number
  size?: number
  className?: string
}

export function TimerRing({ target, total, size = 64, className }: TimerRingProps) {
  const countdown = useCountdown(target, total)
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - countdown.progress)
  const urgent = Boolean(target) && countdown.seconds <= 10

  return (
    <div
      className={cn('relative grid place-items-center', className)}
      style={{ width: size, height: size }}
      role="timer"
      aria-label={
        target ? `Sisa waktu ${formatClock(countdown.seconds)}` : 'Timer belum berjalan'
      }
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-line"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={target ? offset : circumference}
          className={cn('transition-[stroke-dashoffset] duration-300', urgent ? 'text-danger' : 'text-accent')}
        />
      </svg>
      <span
        className={cn(
          'font-display font-extrabold tabular-nums',
          size >= 64 ? 'text-base sm:text-lg' : 'text-sm',
          urgent ? 'text-danger' : 'text-ink',
        )}
      >
        {target ? formatClock(countdown.seconds) : '—'}
      </span>
    </div>
  )
}
