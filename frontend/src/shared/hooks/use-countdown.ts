import { useSyncExternalStore } from 'react'

export interface Countdown {
  seconds: number
  progress: number
  expired: boolean
}

const clockStep = 250

function subscribeToClock(onTick: () => void): () => void {
  const interval = window.setInterval(onTick, clockStep)

  return () => window.clearInterval(interval)
}

function getClockSnapshot(): number {
  return Math.floor(Date.now() / clockStep)
}

export function useCountdown(target: string | null | undefined, totalSeconds: number): Countdown {
  const now = useSyncExternalStore(subscribeToClock, getClockSnapshot) * clockStep

  if (!target) {
    return { seconds: 0, progress: 0, expired: false }
  }

  const end = Date.parse(target)

  if (Number.isNaN(end)) {
    return { seconds: 0, progress: 0, expired: false }
  }

  const remainingMs = Math.max(0, end - now)
  const seconds = Math.ceil(remainingMs / 1000)
  const progress = totalSeconds > 0 ? Math.min(1, remainingMs / (totalSeconds * 1000)) : 0

  return { seconds, progress, expired: remainingMs <= 0 }
}
