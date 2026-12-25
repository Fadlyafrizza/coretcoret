import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type AudioScene = 'lobby' | 'drawing' | 'judging' | 'results'

interface AudioState {
  enabled: boolean
  bgmVolume: number
  sfxVolume: number
  unlocked: boolean
  scene: AudioScene | null
  setEnabled: (enabled: boolean) => void
  setBgmVolume: (volume: number) => void
  setSfxVolume: (volume: number) => void
  setUnlocked: (unlocked: boolean) => void
  setScene: (scene: AudioScene | null) => void
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      enabled: true,
      bgmVolume: 0.12,
      sfxVolume: 0.22,
      unlocked: false,
      scene: null,
      setEnabled: (enabled) => set({ enabled }),
      setBgmVolume: (bgmVolume) => set({ bgmVolume }),
      setSfxVolume: (sfxVolume) => set({ sfxVolume }),
      setUnlocked: (unlocked) => set({ unlocked }),
      setScene: (scene) => set({ scene }),
    }),
    {
      name: 'coretyuk-audio',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ enabled, bgmVolume, sfxVolume }) => ({
        enabled,
        bgmVolume,
        sfxVolume,
      }),
    },
  ),
)
