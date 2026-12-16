import { useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { cn } from '../lib/cn'
import { useDrawingStore } from '../hooks/canvas-store'
import type { Point, Stroke } from '../hooks/canvas-store'

const canvasWidth = 1280
const canvasHeight = 960

function drawStroke(context: CanvasRenderingContext2D, stroke: Stroke): void {
  if (stroke.points.length === 0) {
    return
  }

  context.save()
  context.strokeStyle = stroke.color
  context.fillStyle = stroke.color
  context.lineWidth = stroke.width
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over'

  if (stroke.points.length === 1) {
    const point = stroke.points[0]

    context.beginPath()
    context.arc(point.x, point.y, stroke.width / 2, 0, Math.PI * 2)
    context.fill()
  } else {
    context.beginPath()

    stroke.points.forEach((point, index) => {
      if (index === 0) {
        context.moveTo(point.x, point.y)
      } else {
        context.lineTo(point.x, point.y)
      }
    })

    context.stroke()
  }

  context.restore()
}

interface DrawingCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
  disabled?: boolean
  className?: string
}

export function DrawingCanvas({ canvasRef, disabled = false, className }: DrawingCanvasProps) {
  const strokes = useDrawingStore((state) => state.strokes)
  const color = useDrawingStore((state) => state.color)
  const brushSize = useDrawingStore((state) => state.brushSize)
  const activeTool = useDrawingStore((state) => state.activeTool)
  const addStroke = useDrawingStore((state) => state.addStroke)
  const activeStroke = useRef<Stroke | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    const context = canvas.getContext('2d')

    if (!context) {
      return
    }

    context.clearRect(0, 0, canvas.width, canvas.height)

    for (const stroke of strokes) {
      drawStroke(context, stroke)
    }
  }, [canvasRef, strokes])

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

    event.currentTarget.setPointerCapture(event.pointerId)

    const point = pointFromEvent(event)

    activeStroke.current = {
      id: crypto.randomUUID(),
      points: [point],
      color,
      width: brushSize,
      tool: activeTool,
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const stroke = activeStroke.current
    const canvas = canvasRef.current

    if (disabled || !stroke || !canvas) {
      return
    }

    const context = canvas.getContext('2d')

    if (!context) {
      return
    }

    const point = pointFromEvent(event)
    const previous = stroke.points[stroke.points.length - 1]

    if (!previous) {
      return
    }

    stroke.points.push(point)

    context.save()
    context.strokeStyle = stroke.color
    context.lineWidth = stroke.width
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.globalCompositeOperation =
      stroke.tool === 'eraser' ? 'destination-out' : 'source-over'
    context.beginPath()
    context.moveTo(previous.x, previous.y)
    context.lineTo(point.x, point.y)
    context.stroke()
    context.restore()
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const stroke = activeStroke.current
    activeStroke.current = null

    if (stroke && stroke.points.length > 0) {
      addStroke(stroke)
    }
  }

  return (
    <canvas
      ref={canvasRef}
      width={canvasWidth}
      height={canvasHeight}
      role="application"
      aria-label="Kanvas gambar"
      className={cn(
        'block aspect-[4/3] h-auto w-full touch-none select-none bg-canvas',
        disabled ? 'cursor-not-allowed' : 'cursor-crosshair',
        className,
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    />
  )
}
