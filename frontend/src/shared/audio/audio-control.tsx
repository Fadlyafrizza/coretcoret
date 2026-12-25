import { useEffect, useId, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '../lib/cn'
import { useAudioStore } from './audio.store'

export function AudioControl() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const enabled = useAudioStore((state) => state.enabled)
  const bgmVolume = useAudioStore((state) => state.bgmVolume)
  const sfxVolume = useAudioStore((state) => state.sfxVolume)
  const setEnabled = useAudioStore((state) => state.setEnabled)
  const setBgmVolume = useAudioStore((state) => state.setBgmVolume)
  const setSfxVolume = useAudioStore((state) => state.setSfxVolume)

  useEffect(() => {
    if (!open) return

    function closeOnOutsidePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        rootRef.current?.querySelector('button')?.focus()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative" data-audio-control>
      <button
        type="button"
        className="btn btn-ghost btn-icon size-11 border border-on-bg/20 focus-visible:outline-on-bg"
        aria-label={open ? 'Tutup pengaturan suara' : 'Buka pengaturan suara'}
        aria-expanded={open}
        aria-controls={panelId}
        title="Pengaturan suara"
        onClick={() => setOpen((current) => !current)}
      >
        {enabled ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
      </button>

      {open && (
        <section
          id={panelId}
          aria-label="Pengaturan suara"
          className="card absolute right-0 top-[calc(100%+10px)] z-50 w-[min(18rem,calc(100vw-2rem))] p-4 text-left shadow-lg"
        >
          <div>
            <h2 className="text-sm font-extrabold text-ink">Suara</h2>
            <p className="mt-0.5 text-xs text-muted">Mulai setelah interaksi pertama.</p>
          </div>
          <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Aktifkan suara game"
              className="mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3 text-sm font-bold text-ink transition hover:border-accent active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:transform-none focus-visible:outline-ink"
              onClick={() => setEnabled(!enabled)}
            >
              <span>{enabled ? 'Suara aktif' : 'Suara mati'}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'relative h-7 w-12 shrink-0 rounded-full border transition-colors motion-reduce:transition-none',
                  enabled ? 'border-accent bg-accent' : 'border-line bg-surface',
                )}
              >
                <span
                  className={cn(
                    'absolute left-0.5 top-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform motion-reduce:transition-none',
                    enabled && 'translate-x-5',
                  )}
                />
              </span>
            </button>

          <label htmlFor={`${panelId}-music`} className="mt-4 block text-xs font-bold text-ink">
            Musik latar <span className="font-medium text-muted">{Math.round(bgmVolume * 100)}%</span>
          </label>
          <input
            id={`${panelId}-music`}
            type="range"
            min="0"
            max="0.35"
            step="0.01"
            value={bgmVolume}
            onChange={(event) => setBgmVolume(Number(event.target.value))}
            className="mt-2 h-11 w-full cursor-pointer accent-accent focus-visible:outline-ink"
            aria-label="Volume musik latar"
          />

          <label htmlFor={`${panelId}-effects`} className="mt-3 block text-xs font-bold text-ink">
            Efek suara <span className="font-medium text-muted">{Math.round(sfxVolume * 100)}%</span>
          </label>
          <input
            id={`${panelId}-effects`}
            type="range"
            min="0"
            max="0.8"
            step="0.01"
            value={sfxVolume}
            onChange={(event) => setSfxVolume(Number(event.target.value))}
            className="mt-2 h-11 w-full cursor-pointer accent-accent focus-visible:outline-ink"
            aria-label="Volume efek suara"
          />
        </section>
      )}
    </div>
  )
}
