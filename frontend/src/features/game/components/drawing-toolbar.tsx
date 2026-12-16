import { useEffect, useRef, useState } from 'react'
import { Check, Eraser, Palette, Redo2, Trash2, Undo2 } from 'lucide-react'
import { Wheel } from '@uiw/react-color'
import { cn } from '../../../shared/lib/cn'
import { useDrawingStore } from '../../../shared/hooks/canvas-store'

const palette = [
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

const brushSizes = [
  { value: 4, label: 'Tipis' },
  { value: 10, label: 'Sedang' },
  { value: 22, label: 'Tebal' },
]

interface DrawingToolbarProps {
  onDone: () => void
  submitted: boolean
  disabled?: boolean
  canSubmit: boolean
}

export function DrawingToolbar({
  onDone,
  submitted,
  disabled = false,
  canSubmit,
}: DrawingToolbarProps) {
  const color = useDrawingStore((state) => state.color)
  const brushSize = useDrawingStore((state) => state.brushSize)
  const activeTool = useDrawingStore((state) => state.activeTool)
  const strokes = useDrawingStore((state) => state.strokes)
  const past = useDrawingStore((state) => state.past)
  const future = useDrawingStore((state) => state.future)
  const setColor = useDrawingStore((state) => state.setColor)
  const setBrushSize = useDrawingStore((state) => state.setBrushSize)
  const setActiveTool = useDrawingStore((state) => state.setActiveTool)
  const undo = useDrawingStore((state) => state.undo)
  const redo = useDrawingStore((state) => state.redo)
  const clear = useDrawingStore((state) => state.clear)
  const [wheelOpen, setWheelOpen] = useState(false)
  const wheelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!wheelOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (!wheelRef.current?.contains(event.target as Node)) {
        setWheelOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [wheelOpen])

  return (
    <div className="card flex flex-wrap items-center gap-2 p-2.5 sm:p-3">
      <div className="flex max-w-[220px] flex-wrap items-center gap-1.5">
        {palette.map((swatch) => {
          const selected = color.toLowerCase() === swatch.toLowerCase()

          return (
            <button
              key={swatch}
              type="button"
              aria-label={`Warna ${swatch}`}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => setColor(swatch)}
              className={cn(
                'size-6 rounded-full border border-black/15 transition hover:scale-110',
                selected && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
              )}
              style={{ backgroundColor: swatch }}
            />
          )
        })}
      </div>

      <span className="mx-1 hidden h-7 w-px bg-line sm:block" aria-hidden="true" />

      <div ref={wheelRef} className="relative">
        <button
          type="button"
          className="btn btn-secondary btn-icon size-9"
          aria-label="Pilih warna lain"
          aria-expanded={wheelOpen}
          disabled={disabled}
          onClick={() => setWheelOpen((current) => !current)}
        >
          <span className="relative">
            <Palette className="size-4" />
            <span
              className="absolute -bottom-1 -right-1 size-2.5 rounded-full border border-surface"
              style={{ backgroundColor: color }}
            />
          </span>
        </button>

        {wheelOpen && (
          <div className="card absolute bottom-[calc(100%+10px)] left-1/2 z-30 w-auto -translate-x-1/2 p-3">
            <Wheel
              color={color}
              width={180}
              onChange={(nextColor) => setColor(nextColor.hex)}
            />
            <p className="mt-2 text-center font-mono text-xs font-bold uppercase text-muted">
              {color}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        {brushSizes.map((size) => (
          <button
            key={size.value}
            type="button"
            aria-label={`Kuas ${size.label}`}
            aria-pressed={brushSize === size.value}
            disabled={disabled}
            onClick={() => setBrushSize(size.value)}
            className={cn(
              'grid size-9 place-items-center rounded-xl border transition',
              brushSize === size.value
                ? 'border-accent bg-accent/15'
                : 'border-line bg-surface-2 hover:border-accent/60',
            )}
          >
            <span
              className="rounded-full bg-ink"
              style={{ width: Math.max(4, size.value / 2.2), height: Math.max(4, size.value / 2.2) }}
            />
          </button>
        ))}
      </div>

      <button
        type="button"
        className={cn(
          'btn btn-icon size-9 border',
          activeTool === 'eraser'
            ? 'border-accent bg-accent text-accent-ink'
            : 'border-line bg-surface-2 text-ink',
        )}
        aria-label="Penghapus"
        aria-pressed={activeTool === 'eraser'}
        disabled={disabled}
        onClick={() => setActiveTool(activeTool === 'eraser' ? 'brush' : 'eraser')}
      >
        <Eraser className="size-4" />
      </button>

      <span className="mx-1 hidden h-7 w-px bg-line sm:block" aria-hidden="true" />

      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn btn-secondary btn-icon size-9"
          aria-label="Undo"
          disabled={disabled || past.length === 0}
          onClick={undo}
        >
          <Undo2 className="size-4" />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon size-9"
          aria-label="Redo"
          disabled={disabled || future.length === 0}
          onClick={redo}
        >
          <Redo2 className="size-4" />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-icon size-9"
          aria-label="Hapus semua coretan"
          disabled={disabled || strokes.length === 0}
          onClick={clear}
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      <button
        type="button"
        className="btn btn-primary ml-auto w-full sm:w-auto"
        onClick={onDone}
        disabled={disabled || submitted || !canSubmit}
      >
        {submitted ? (
          <>
            <Check className="size-4" />
            Terkirim
          </>
        ) : (
          <>
            <Check className="size-4" />
            Selesai
          </>
        )}
      </button>
    </div>
  )
}
