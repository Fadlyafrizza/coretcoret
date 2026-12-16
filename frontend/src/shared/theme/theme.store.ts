import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type ThemeName = 'green' | 'classic' | 'night'

interface ThemeState {
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
}

export const themeOptions: Array<{
  id: ThemeName
  label: string
  description: string
  swatches: [string, string, string]
}> = [
  {
    id: 'green',
    label: 'Hijau Kertas',
    description: 'Hijau tumbuh, kertas hangat',
    swatches: ['#315b40', '#f4f4ed', '#e4b64b'],
  },
  {
    id: 'classic',
    label: 'Kertas Klasik',
    description: 'Krem, tinta, dan terracotta',
    swatches: ['#d9cab0', '#fcf8ee', '#c9553a'],
  },
  {
    id: 'night',
    label: 'Malam',
    description: 'Gelap, tenang, tetap seru',
    swatches: ['#0e1511', '#18211b', '#c7f36b'],
  },
]

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'green',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'coretyuk-theme',
      storage: createJSONStorage(() => localStorage),
    },
  ),
)
