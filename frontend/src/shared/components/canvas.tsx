import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { cn } from '../lib/cn'
import { useDrawingStore } from '../hooks/canvas-store'
import type { DrawingTool, Point, Stroke } from '../hooks/canvas-store'

const canvasWidth = 1280
const canvasHeight = 960
const fillTolerance = 24

function traceStroke(context: CanvasRenderingContext2D, points: Point[]): void {
  context.beginPath()

  points.forEach((point, index) => {
    if (index === 0) {
      context.moveTo(point.x, point.y)
    } else {
      context.lineTo(point.x, point.y)
    }
  })

  context.stroke()
}

interface FillResult {
  filled: boolean
  touchesEdge: boolean
}

function fillRegion(context: CanvasRenderingContext2D, point: Point, color: string): FillResult {
  const width = context.canvas.width
  const height = context.canvas.height
  const x = Math.floor(point.x)
  const y = Math.floor(point.y)
  const skipped: FillResult = { filled: false, touchesEdge: false }

  if (x < 0 || y < 0 || x >= width || y >= height) {
    return skipped
  }

  const image = context.getImageData(0, 0, width, height)
  const pixels = image.data
  const startIndex = (y * width + x) * 4
  const target = [pixels[startIndex], pixels[startIndex + 1], pixels[startIndex + 2], pixels[startIndex + 3]]
  const replacement = color.match(/[\da-f]{2}/gi)?.map((channel) => Number.parseInt(channel, 16))

  if (!replacement || replacement.length < 3) {
    return skipped
  }

  if (
    Math.abs((target[0] ?? 0) - (replacement[0] ?? 0)) <= fillTolerance &&
    Math.abs((target[1] ?? 0) - (replacement[1] ?? 0)) <= fillTolerance &&
    Math.abs((target[2] ?? 0) - (replacement[2] ?? 0)) <= fillTolerance &&
    Math.abs((target[3] ?? 0) - 255) <= fillTolerance
  ) {
    return skipped
  }

  const pixelCount = width * height
  const queue = new Uint32Array(pixelCount)
  const visited = new Uint8Array(pixelCount)
  const start = y * width + x
  let readIndex = 0
  let writeIndex = 1
  let touchesEdge = false
  queue[0] = start
  visited[start] = 1

  function matches(pixelIndex: number): boolean {
    const index = pixelIndex * 4

    return (
      Math.abs((pixels[index] ?? 0) - (target[0] ?? 0)) <= fillTolerance &&
      Math.abs((pixels[index + 1] ?? 0) - (target[1] ?? 0)) <= fillTolerance &&
      Math.abs((pixels[index + 2] ?? 0) - (target[2] ?? 0)) <= fillTolerance &&
      Math.abs((pixels[index + 3] ?? 0) - (target[3] ?? 0)) <= fillTolerance
    )
  }

  while (readIndex < writeIndex) {
    const pixelIndex = queue[readIndex]
    readIndex += 1

    if (pixelIndex === undefined || !matches(pixelIndex)) {
      continue
    }

    const pixelX = pixelIndex % width
    const pixelY = Math.floor(pixelIndex / width)
    const left = pixelIndex - 1
    const right = pixelIndex + 1
    const above = pixelIndex - width
    const below = pixelIndex + width

    if (pixelX === 0 || pixelY === 0 || pixelX === width - 1 || pixelY === height - 1) {
      touchesEdge = true
    }

    if (pixelX > 0 && !visited[left] && matches(left)) {
      visited[left] = 1
      queue[writeIndex] = left
      writeIndex += 1
    }
    if (pixelX < width - 1 && !visited[right] && matches(right)) {
      visited[right] = 1
      queue[writeIndex] = right
      writeIndex += 1
    }
    if (pixelY > 0 && !visited[above] && matches(above)) {
      visited[above] = 1
      queue[writeIndex] = above
      writeIndex += 1
    }
    if (pixelY < height - 1 && !visited[below] && matches(below)) {
      visited[below] = 1
      queue[writeIndex] = below
      writeIndex += 1
    }
  }

  const fillColor = [replacement[0] ?? 0, replacement[1] ?? 0, replacement[2] ?? 0, 255]

  for (let index = 0; index < writeIndex; index += 1) {
    const pixelIndex = queue[index]

    if (pixelIndex === undefined || !matches(pixelIndex)) {
      continue
    }

    const colorIndex = pixelIndex * 4
    pixels[colorIndex] = fillColor[0] ?? 0
    pixels[colorIndex + 1] = fillColor[1] ?? 0
    pixels[colorIndex + 2] = fillColor[2] ?? 0
    pixels[colorIndex + 3] = fillColor[3] ?? 255
  }

  context.putImageData(image, 0, 0)

  return { filled: true, touchesEdge }
}

function drawStroke(
  context: CanvasRenderingContext2D,
  stroke: Stroke,
  background: string,
): void {
  const first = stroke.points[0]

  if (!first) {
    return
  }

  if (stroke.tool === 'fill') {
    fillRegion(context, first, stroke.color)
    return
  }

  context.save()
  context.strokeStyle = stroke.tool === 'eraser' ? background : stroke.color
  context.fillStyle = context.strokeStyle
  context.lineWidth = stroke.width
  context.lineCap = stroke.tool === 'marker' ? 'square' : 'round'
  context.lineJoin = 'round'

  if (stroke.tool === 'pencil') {
    context.globalAlpha = 0.76
    context.lineWidth = stroke.width * 0.82
  } else if (stroke.tool === 'marker') {
    context.lineWidth = stroke.width * 1.12
  } else if (stroke.tool === 'highlighter') {
    context.globalAlpha = 0.3
    context.lineWidth = stroke.width * 1.45
  }

  if (stroke.tool === 'line' || stroke.tool === 'rectangle' || stroke.tool === 'circle') {
    const last = stroke.points[stroke.points.length - 1]

    if (!last) {
      context.restore()
      return
    }

    context.beginPath()

    if (stroke.tool === 'line') {
      context.moveTo(first.x, first.y)
      context.lineTo(last.x, last.y)
    } else if (stroke.tool === 'rectangle') {
      context.rect(first.x, first.y, last.x - first.x, last.y - first.y)
    } else {
      const radius = Math.hypot(last.x - first.x, last.y - first.y)
      context.arc(first.x, first.y, radius, 0, Math.PI * 2)
    }

    context.stroke()
    context.restore()
    return
  }

  if (stroke.points.length === 1) {
    context.beginPath()
    context.arc(first.x, first.y, context.lineWidth / 2, 0, Math.PI * 2)
    context.fill()
  } else {
    traceStroke(context, stroke.points)
  }

  if (stroke.tool === 'pencil') {
    context.globalAlpha = 0.2
    context.lineWidth = Math.max(1, stroke.width * 0.2)
    context.setLineDash([Math.max(1, stroke.width * 0.12), Math.max(1, stroke.width * 0.08)])
    traceStroke(context, stroke.points)
  }

  context.restore()
}

function renderStrokes(
  context: CanvasRenderingContext2D,
  strokes: Stroke[],
  background: string,
  preview?: Stroke | null,
): void {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height)
  context.fillStyle = background
  context.fillRect(0, 0, context.canvas.width, context.canvas.height)

  for (const stroke of strokes) {
    drawStroke(context, stroke, background)
  }

  if (preview) {
    drawStroke(context, preview, background)
  }
}

function isShapeTool(tool: DrawingTool): boolean {
  return tool === 'line' || tool === 'rectangle' || tool === 'circle'
}

interface DrawingCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
  disabled?: boolean
  className?: string
}

export function DrawingCanvas({ canvasRef, disabled = false, className }: DrawingCanvasProps) {
  const strokes = useDrawingStore((state) => state.strokes)
  const background = useDrawingStore((state) => state.background)
  const color = useDrawingStore((state) => state.color)
  const brushSize = useDrawingStore((state) => state.brushSize)
  const activeTool = useDrawingStore((state) => state.activeTool)
  const addStroke = useDrawingStore((state) => state.addStroke)
  const applyFill = useDrawingStore((state) => state.applyFill)
  const activeStroke = useRef<Stroke | null>(null)
  const [cursorPreview, setCursorPreview] = useState<{ x: number; y: number; scale: number } | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const hintTimer = useRef<number | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (context) {
      renderStrokes(context, strokes, background)
    }
  }, [background, canvasRef, strokes])

  useEffect(() => {
    return () => {
      if (hintTimer.current !== null) {
        window.clearTimeout(hintTimer.current)
      }
    }
  }, [])

  function showHint(message: string) {
    setHint(message)

    if (hintTimer.current !== null) {
      window.clearTimeout(hintTimer.current)
    }

    hintTimer.current = window.setTimeout(() => setHint(null), 2_500)
  }

  function pointFromEvent(event: ReactPointerEvent<HTMLCanvasElement>): Point {
    const canvas = event.currentTarget
    const rect = canvas.getBoundingClientRect()

    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (disabled || event.button !== 0) {
      return
    }

    const point = pointFromEvent(event)

    if (activeTool === 'fill') {
      const context = event.currentTarget.getContext('2d')
      const result = context ? fillRegion(context, point, color) : { filled: false, touchesEdge: false }

      if (!result.filled) {
        showHint('Warna ini sudah mengisi area tersebut.')
        return
      }

      const stroke: Stroke = {
        id: crypto.randomUUID(),
        points: [point],
        color,
        width: brushSize,
        tool: activeTool,
      }

      if (result.touchesEdge) {
        applyFill(null, color)
        showHint('Seluruh kanvas terisi. Ctrl+Z untuk membatalkan.')
      } else {
        applyFill(stroke, null)
      }
      return
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    setCursorPreview(null)

    const stroke: Stroke = {
      id: crypto.randomUUID(),
      points: [point],
      color: activeTool === 'eraser' ? background : color,
      width: brushSize,
      tool: activeTool,
    }
    activeStroke.current = stroke

    if (!isShapeTool(activeTool)) {
      const context = event.currentTarget.getContext('2d')

      if (context) {
        drawStroke(context, stroke, background)
      }
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget
    const rect = canvas.getBoundingClientRect()
    const point = pointFromEvent(event)
    const stroke = activeStroke.current

    if (!stroke) {
      if (!disabled) {
        setCursorPreview({
          x: (event.clientX - rect.left) / rect.width,
          y: (event.clientY - rect.top) / rect.height,
          scale: rect.width / canvas.width,
        })
      }
      return
    }

    if (disabled) {
      return
    }

    const previous = stroke.points[stroke.points.length - 1]

    if (!previous) {
      return
    }

    stroke.points.push(point)
    const context = canvas.getContext('2d')

    if (!context) {
      return
    }

    if (isShapeTool(stroke.tool)) {
      renderStrokes(context, strokes, background, stroke)
    } else {
      drawStroke(
        context,
        {
          ...stroke,
          points: [previous, point],
        },
        background,
      )
    }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const stroke = activeStroke.current
    activeStroke.current = null

    if (!stroke) {
      return
    }

    if (isShapeTool(stroke.tool) && stroke.points.length < 2) {
      const context = event.currentTarget.getContext('2d')

      if (context) {
        renderStrokes(context, strokes, background)
      }
      return
    }

    addStroke(stroke)
  }

  function handlePointerLeave() {
    if (!activeStroke.current) {
      setCursorPreview(null)
    }
  }

  const cursorSize = cursorPreview ? Math.max(8, brushSize * cursorPreview.scale) : 0
  const cursorOpacity = activeTool === 'highlighter' ? 0.28 : 0.55
  const cursorColor = activeTool === 'eraser' ? background : color

  return (
    <div className="relative w-full">
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        role="application"
        aria-label="Kanvas gambar"
        tabIndex={disabled ? -1 : 0}
        className={cn(
          'block aspect-[4/3] h-auto w-full touch-none select-none rounded-[14px]',
          disabled ? 'cursor-not-allowed' : 'cursor-crosshair',
          className,
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      />
      {hint && !disabled && (
        <p
          role="status"
          className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-lg bg-surface px-3 py-2 text-center text-xs font-bold text-ink shadow-sm"
        >
          {hint}
        </p>
      )}
      {cursorPreview && !disabled && activeTool !== 'fill' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-ink/70"
          style={{
            left: `${cursorPreview.x * 100}%`,
            top: `${cursorPreview.y * 100}%`,
            width: cursorSize,
            height: cursorSize,
            transform: 'translate(-50%, -50%)',
            backgroundColor: cursorColor,
            opacity: cursorOpacity,
          }}
        />
      )}
    </div>
  )
}
