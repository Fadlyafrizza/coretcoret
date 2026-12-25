import { useEffect } from 'react'
import type { RefObject } from 'react'
import { useDrawingStore } from './canvas-store'
import type { DrawingTool } from './canvas-store'

const toolKeys: Record<string, DrawingTool> = {
  p: 'pencil',
  m: 'marker',
  h: 'highlighter',
  e: 'eraser',
  g: 'fill',
  l: 'line',
  r: 'rectangle',
  c: 'circle',
}

const sizeKeys: Record<string, number> = {
  '1': 4,
  '2': 10,
  '3': 22,
}

const sizeSteps = [2, 4, 7, 10, 16, 22, 32]

function nextSize(current: number, direction: 1 | -1): number {
  const index = sizeSteps.indexOf(current)
  const nextIndex = Math.min(sizeSteps.length - 1, Math.max(0, index + direction))

  return sizeSteps[nextIndex] ?? current
}

export function useDrawingShortcuts(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    if (!enabled) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (document.activeElement !== canvasRef.current) {
        return
      }

      const state = useDrawingStore.getState()
      const key = event.key.toLowerCase()
      const withModifier = event.ctrlKey || event.metaKey

      if (withModifier && key === 'z') {
        event.preventDefault()

        if (event.shiftKey) {
          state.redo()
        } else {
          state.undo()
        }
        return
      }

      if (withModifier && key === 'y') {
        event.preventDefault()
        state.redo()
        return
      }

      if (withModifier || event.altKey) {
        return
      }

      const tool = toolKeys[key]

      if (tool) {
        event.preventDefault()
        state.setActiveTool(tool)
        return
      }

      const size = sizeKeys[key]

      if (size !== undefined) {
        event.preventDefault()
        state.setBrushSize(size)
        return
      }

      if (key === '[') {
        event.preventDefault()
        state.setBrushSize(nextSize(state.brushSize, -1))
        return
      }

      if (key === ']') {
        event.preventDefault()
        state.setBrushSize(nextSize(state.brushSize, 1))
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [canvasRef, enabled])
}
