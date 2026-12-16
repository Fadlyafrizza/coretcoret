import { create } from 'zustand'

export interface Point {
  x: number
  y: number
}

export interface Stroke {
  id: string
  points: Point[]
  color: string
  width: number
  tool: 'brush' | 'eraser'
}

interface DrawingState {
  color: string
  brushSize: number
  activeTool: 'brush' | 'eraser'

  strokes: Stroke[]
  past: Stroke[][]
  future: Stroke[][]

  setColor: (color: string) => void
  setBrushSize: (size: number) => void
  setActiveTool: (tool: 'brush' | 'eraser') => void

  addStroke: (stroke: Stroke) => void
  undo: () => void
  redo: () => void
  clear: () => void
  resetCanvas: () => void
}

const maxHistory = 40

export const useDrawingStore = create<DrawingState>((set) => ({
  color: '#20231f',
  brushSize: 10,
  activeTool: 'brush',

  strokes: [],
  past: [],
  future: [],

  setColor: (color) => set({ color, activeTool: 'brush' }),
  setBrushSize: (size) => set({ brushSize: size }),
  setActiveTool: (tool) => set({ activeTool: tool }),

  addStroke: (stroke) =>
    set((state) => ({
      past: [...state.past.slice(-(maxHistory - 1)), state.strokes],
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
        strokes: previous,
        future: [state.strokes, ...state.future],
      }
    }),

  redo: () =>
    set((state) => {
      const next = state.future[0]

      if (next === undefined) {
        return state
      }

      return {
        past: [...state.past, state.strokes],
        strokes: next,
        future: state.future.slice(1),
      }
    }),

  clear: () =>
    set((state) => {
      if (state.strokes.length === 0) {
        return state
      }

      return {
        past: [...state.past.slice(-(maxHistory - 1)), state.strokes],
        strokes: [],
        future: [],
      }
    }),

  resetCanvas: () =>
    set({
      strokes: [],
      past: [],
      future: [],
      activeTool: 'brush',
    }),
}))
