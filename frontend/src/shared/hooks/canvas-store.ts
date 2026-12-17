import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface Point {
  x: number
  y: number
}

export type DrawingTool =
  | 'pencil'
  | 'marker'
  | 'highlighter'
  | 'eraser'
  | 'fill'
  | 'line'
  | 'rectangle'
  | 'circle'

export interface Stroke {
  id: string
  points: Point[]
  color: string
  width: number
  tool: DrawingTool
}

export const paperColor = '#fffdf7'
export const maxRecentColors = 6

interface Snapshot {
  strokes: Stroke[]
  background: string
}

interface DrawingState {
  color: string
  brushSize: number
  activeTool: DrawingTool
  background: string
  recentColors: string[]

  strokes: Stroke[]
  past: Snapshot[]
  future: Snapshot[]

  setColor: (color: string) => void
  rememberColor: (color: string) => void
  setBrushSize: (size: number) => void
  setActiveTool: (tool: DrawingTool) => void
  applyFill: (stroke: Stroke | null, background: string | null) => void

  addStroke: (stroke: Stroke) => void
  undo: () => void
  redo: () => void
  clear: () => void
  resetCanvas: () => void
}

const maxHistory = 40

function snapshot(state: { strokes: Stroke[]; background: string }): Snapshot {
  return { strokes: state.strokes, background: state.background }
}

function withRecentColor(recentColors: string[], color: string): string[] {
  return [
    color,
    ...recentColors.filter((recent) => recent.toLowerCase() !== color.toLowerCase()),
  ].slice(0, maxRecentColors)
}

export const useDrawingStore = create<DrawingState>()(
  persist(
    (set) => ({
      color: '#20231f',
      brushSize: 10,
      activeTool: 'pencil',
      background: paperColor,
      recentColors: [],

      strokes: [],
      past: [],
      future: [],

      setColor: (color) => set({ color }),

      rememberColor: (color) =>
        set((state) => ({
          recentColors: withRecentColor(state.recentColors, color),
        })),

      setBrushSize: (size) => set({ brushSize: size }),
      setActiveTool: (tool) => set({ activeTool: tool }),

      applyFill: (stroke, background) =>
        set((state) => {
          const nextBackground = background ?? state.background

          return {
            background: nextBackground,
            past: [...state.past.slice(-(maxHistory - 1)), snapshot(state)],
            strokes: stroke ? [...state.strokes, stroke] : state.strokes,
            future: [],
          }
        }),

      addStroke: (stroke) =>
        set((state) => ({
          past: [...state.past.slice(-(maxHistory - 1)), snapshot(state)],
          strokes: [...state.strokes, stroke],
          future: [],
        })),

      undo: () =>
        set((state) => {
          const previous = state.past[state.past.length - 1]

          if (previous === undefined) {
            return state
          }

          return {
            past: state.past.slice(0, -1),
            strokes: previous.strokes,
            background: previous.background,
            future: [snapshot(state), ...state.future],
          }
        }),

      redo: () =>
        set((state) => {
          const next = state.future[0]

          if (next === undefined) {
            return state
          }

          return {
            past: [...state.past, snapshot(state)],
            strokes: next.strokes,
            background: next.background,
            future: state.future.slice(1),
          }
        }),

      clear: () =>
        set((state) => {
          if (state.strokes.length === 0) {
            return state
          }

          return {
            past: [...state.past.slice(-(maxHistory - 1)), snapshot(state)],
            strokes: [],
            future: [],
          }
        }),

      resetCanvas: () =>
        set({
          strokes: [],
          past: [],
          future: [],
          background: paperColor,
          activeTool: 'pencil',
        }),
    }),
    {
      name: 'coretyuk-drawing',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ recentColors: state.recentColors }),
    },
  ),
)
