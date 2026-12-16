import { cn } from '../../../shared/lib/cn'

const scoreLabels: Record<number, string> = {
  1: 'Hmm, apa ini?',
  2: 'Masih nebak',
  3: 'Lumayan bikin bingung',
  4: 'Ada idenya',
  5: 'Cukup lucu',
  6: 'Bagus juga',
  7: 'Kreatif!',
  8: 'Keren banget',
  9: 'Hampir sempurna',
  10: 'Mahakarya!',
}

interface RatingScaleProps {
  value: number | null
  onChange: (score: number) => void
  disabled?: boolean
}

export function RatingScale({ value, onChange, disabled = false }: RatingScaleProps) {
  return (
    <div>
      <div
        role="group"
        aria-label="Pilih nilai 1 sampai 10"
        className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
      >
        {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => {
          const selected = value === score

          return (
            <button
              key={score}
              type="button"
              aria-pressed={selected}
              aria-label={`Nilai ${score}: ${scoreLabels[score]}`}
              disabled={disabled}
              onClick={() => onChange(score)}
              className={cn(
                'group grid aspect-square place-items-center rounded-xl border text-base font-extrabold tabular-nums transition sm:aspect-auto sm:py-2.5',
                selected
                  ? 'border-accent bg-accent text-accent-ink shadow-sm'
                  : 'border-line bg-surface-2 text-ink hover:-translate-y-0.5 hover:border-accent/60',
                disabled && 'hover:translate-y-0',
              )}
            >
              {score}
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[0.68rem] font-semibold text-muted">
        <span>1 · belum kebaca</span>
        <span
          className={cn(
            'truncate rounded-full px-2.5 py-0.5 text-center transition',
            value ? 'bg-accent/15 font-bold text-ink' : 'text-muted',
          )}
          aria-live="polite"
        >
          {value ? scoreLabels[value] : 'Pilih nilai jujurmu'}
        </span>
        <span>10 · mahakarya</span>
      </div>
    </div>
  )
}
