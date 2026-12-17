import { useState } from 'react'
import { Palette } from 'lucide-react'
import { cn } from '../../../shared/lib/cn'
import { useDrawingStore } from '../../../shared/hooks/canvas-store'
import { Modal } from '../../../shared/components/modal'
import { ColorPickerPanel } from './color-picker-panel'

const drawingPalette = [
  '#20231f',
  '#5b5f57',
  '#b84a32',
  '#e2725b',
  '#e4b64b',
  '#7a9e3b',
  '#2f7d6d',
  '#3b6ea8',
  '#7b5ea7',
  '#c2557a',
  '#8a5a3b',
  '#fffdf7',
]

interface DrawingPaletteProps {
  disabled?: boolean
}

export function DrawingPalette({ disabled = false }: DrawingPaletteProps) {
  const color = useDrawingStore((state) => state.color)
  const recentColors = useDrawingStore((state) => state.recentColors)
  const setColor = useDrawingStore((state) => state.setColor)
  const rememberColor = useDrawingStore((state) => state.rememberColor)
  const [pickerOpen, setPickerOpen] = useState(false)

  function chooseColor(next: string) {
    setColor(next)
    rememberColor(next)
  }

  const pickerButton = (
    <button
      type="button"
      className="btn btn-secondary btn-icon size-11 shrink-0"
      aria-label="Buka pemilih warna"
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={() => setPickerOpen(true)}
    >
      <span className="relative">
        <Palette className="size-4" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 size-2.5 rounded-full border border-surface"
          style={{ backgroundColor: color }}
        />
      </span>
    </button>
  )

  return (
    <>
      <div className="hidden lg:block">
        <div className="card flex flex-col items-center gap-2 p-2">
          <div className="grid grid-cols-2" role="group" aria-label="Pilih warna">
            {drawingPalette.map((swatch) => {
              const selected = color.toLowerCase() === swatch.toLowerCase()

              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Warna ${swatch}`}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => chooseColor(swatch)}
                  className="grid size-11 place-items-center rounded-xl transition hover:bg-surface-2"
                >
                  <span
                    className={cn(
                      'size-7 rounded-full border border-black/20',
                      selected && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                </button>
              )
            })}
          </div>

          <div className="h-px w-full bg-line" />

          {pickerButton}

          {recentColors.length > 0 && (
            <div
              className="grid grid-cols-2"
              role="group"
              aria-label="Warna terakhir dipakai"
            >
              {recentColors.map((recent) => {
                const selected = color.toLowerCase() === recent.toLowerCase()

                return (
                  <button
                    key={recent}
                    type="button"
                    aria-label={`Warna terakhir ${recent}`}
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => setColor(recent)}
                    className="grid size-11 place-items-center rounded-xl transition hover:bg-surface-2"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-6 rounded-full border border-black/20',
                        selected && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
                      )}
                      style={{ backgroundColor: recent }}
                    />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="min-w-0 lg:hidden">
        <div className="card flex min-w-0 items-center gap-2 p-2">
          <div
            className="scrollbar-thin flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
            role="group"
            aria-label="Pilih warna"
          >
            {drawingPalette.map((swatch) => {
              const selected = color.toLowerCase() === swatch.toLowerCase()

              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Warna ${swatch}`}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => chooseColor(swatch)}
                  className="grid size-11 shrink-0 place-items-center rounded-xl transition hover:bg-surface-2"
                >
                  <span
                    className={cn(
                      'size-7 rounded-full border border-black/20',
                      selected && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                </button>
              )
            })}
          </div>

          {pickerButton}
        </div>
      </div>

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Pilih warna"
        description="Geser untuk memilih rona, lalu atur gelap terangnya."
        className="max-w-sm"
      >
        <ColorPickerPanel
          color={color}
          onChange={chooseColor}
          recentColors={recentColors}
        />
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setPickerOpen(false)}
          >
            Pakai warna ini
          </button>
        </div>
      </Modal>
    </>
  )
}
