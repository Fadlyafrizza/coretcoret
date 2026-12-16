import { useEffect, useRef, useState } from 'react'
import { Check, Palette } from 'lucide-react'
import { cn } from '../lib/cn'
import { themeOptions, useThemeStore } from '../theme/theme.store'

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const activeTheme = themeOptions.find((option) => option.id === theme) ?? themeOptions[0]

  useEffect(() => {
    if (!open) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative z-40">
      <button
        type="button"
        className="btn btn-ghost btn-sm border"
        style={{ borderColor: 'color-mix(in srgb, var(--on-bg) 22%, transparent)' }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Ganti tema tampilan"
        onClick={() => setOpen((current) => !current)}
      >
        <Palette className="size-4" />
        <span className="hidden sm:inline">{activeTheme.label}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="card absolute right-0 top-[calc(100%+10px)] w-64 overflow-hidden p-2"
        >
          {themeOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={option.id === theme}
              className={cn(
                'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface-2',
                option.id === theme && 'bg-surface-2',
              )}
              onClick={() => {
                setTheme(option.id)
                setOpen(false)
              }}
            >
              <span className="flex shrink-0 -space-x-1.5">
                {option.swatches.map((swatch) => (
                  <span
                    key={swatch}
                    className="size-5 rounded-full border-2 border-surface"
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink">{option.label}</span>
                <span className="block truncate text-[0.7rem] text-muted">{option.description}</span>
              </span>
              {option.id === theme && <Check className="size-4 shrink-0 text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
