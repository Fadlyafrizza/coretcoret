import { useId, useState } from 'react'
import { Colorful } from '@uiw/react-color'
import { Check } from 'lucide-react'
import { cn } from '../../../shared/lib/cn'

const hexPattern = /^#?[0-9a-f]{6}$/i

function normalizeHex(value: string): string | null {
  const trimmed = value.trim()

  if (!hexPattern.test(trimmed)) {
    return null
  }

  return `#${trimmed.replace('#', '').toLowerCase()}`
}

interface ColorPickerPanelProps {
  color: string
  onChange: (color: string) => void
  recentColors: string[]
  className?: string
}

export function ColorPickerPanel({
  color,
  onChange,
  recentColors,
  className,
}: ColorPickerPanelProps) {
  const inputId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)

  function commitDraft() {
    if (draft === null) {
      return
    }

    const normalized = normalizeHex(draft)

    if (normalized === null) {
      setInvalid(true)
      return
    }

    setInvalid(false)
    setDraft(null)

    if (normalized !== color.toLowerCase()) {
      onChange(normalized)
    }
  }

  function pickColor(next: string) {
    setDraft(null)
    setInvalid(false)
    onChange(next)
  }

  return (
    <div className={cn('grid gap-3', className)}>
      <Colorful
        color={color}
        disableAlpha
        onChange={(next) => pickColor(next.hex)}
        style={{ width: '100%' }}
      />

      <div>
        <label
          htmlFor={inputId}
          className="text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-muted"
        >
          Kode warna
        </label>
        <div className="mt-1 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-9 shrink-0 rounded-lg border border-line"
            style={{ backgroundColor: color }}
          />
          <input
            id={inputId}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={draft ?? color}
            maxLength={7}
            aria-invalid={invalid}
            aria-describedby={invalid ? `${inputId}-error` : undefined}
            onChange={(event) => {
              setDraft(event.target.value)
              setInvalid(false)
            }}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitDraft()
              }
            }}
            className="field min-h-11 flex-1 py-2 font-mono text-sm font-bold uppercase tracking-wide"
          />
        </div>
        {invalid && (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="mt-1 text-[0.68rem] font-semibold text-danger"
          >
            Pakai format 6 digit heksadesimal, misalnya #b84a32.
          </p>
        )}
      </div>

      <div>
        <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-muted">
          Terakhir dipakai
        </p>
        {recentColors.length === 0 ? (
          <p className="mt-1.5 text-xs font-semibold text-muted">
            Warna yang kamu pakai akan muncul di sini.
          </p>
        ) : (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {recentColors.map((recent) => {
              const selected = recent.toLowerCase() === color.toLowerCase()

              return (
                <button
                  key={recent}
                  type="button"
                  aria-label={`Pakai warna ${recent}`}
                  aria-pressed={selected}
                  onClick={() => pickColor(recent)}
                  className={cn(
                    'grid size-9 place-items-center rounded-lg border transition',
                    selected
                      ? 'border-accent ring-2 ring-accent/40'
                      : 'border-line hover:border-accent/60',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-6 place-items-center rounded-md border border-black/10"
                    style={{ backgroundColor: recent }}
                  >
                    {selected && <Check className="size-3.5 text-white mix-blend-difference" />}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
