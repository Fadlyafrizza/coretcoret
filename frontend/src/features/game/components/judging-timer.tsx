import { useCountdown } from '../../../shared/hooks/use-countdown'
import { formatClock } from '../../../shared/lib/format'
import { cn } from '../../../shared/lib/cn'

interface JudgingTimerProps {
  target: string | null | undefined
  total: number
}

export function JudgingTimer({ target, total }: JudgingTimerProps) {
  const countdown = useCountdown(target, total)
  const expired = Boolean(target) && countdown.expired
  const urgent = Boolean(target) && !expired && countdown.seconds <= 10
  const progress = target ? Math.min(Math.max(countdown.progress, 0), 1) : 0

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-3 py-2.5 sm:px-4',
        urgent || expired
          ? 'border-danger/40 bg-danger/10'
          : 'border-line bg-surface-2',
      )}
      role="timer"
      aria-label={
        expired
          ? 'Waktu menilai habis'
          : target
            ? `Sisa waktu menilai ${formatClock(countdown.seconds)}`
            : 'Timer menilai belum berjalan'
      }
    >
      <div className="flex items-baseline gap-2">
        <span
          className={cn(
            'font-display text-3xl font-extrabold tabular-nums leading-none sm:text-4xl',
            urgent || expired ? 'text-danger' : 'text-ink',
          )}
        >
          {expired ? '0:00' : formatClock(countdown.seconds)}
        </span>
        <span
          className={cn(
            'text-[0.68rem] font-extrabold uppercase tracking-[0.12em]',
            urgent || expired ? 'text-ink' : 'text-ink/80',
          )}
        >
          Sisa waktu
        </span>
      </div>

      <div className="min-w-[120px] flex-1">
        <div className="h-2 overflow-hidden rounded-full bg-line">
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300 ease-linear',
              urgent || expired ? 'bg-danger' : 'bg-accent',
            )}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p
          className={cn(
            'mt-1 text-[0.68rem] font-semibold',
            urgent || expired ? 'font-bold text-ink' : 'text-ink/80',
          )}
          aria-live="polite"
        >
          {expired
            ? 'Waktu habis, menunggu gambar berikutnya.'
            : urgent
              ? 'Waktu hampir habis, pilih nilaimu sekarang.'
              : 'Untuk gambar yang sedang dinilai ini.'}
        </p>
      </div>
    </div>
  )
}
