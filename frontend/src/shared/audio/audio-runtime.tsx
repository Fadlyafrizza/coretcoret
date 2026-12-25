import { useEffect } from 'react'
import { playSound, syncBackgroundMusic, unlockAudio } from './audio.service'
import { useAudioStore } from './audio.store'

export function AudioRuntime() {
  const enabled = useAudioStore((state) => state.enabled)
  const bgmVolume = useAudioStore((state) => state.bgmVolume)
  const scene = useAudioStore((state) => state.scene)
  const unlocked = useAudioStore((state) => state.unlocked)

  useEffect(() => {
    syncBackgroundMusic(enabled, unlocked, bgmVolume, scene)
  }, [bgmVolume, enabled, scene, unlocked])

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      unlockAudio()

      if (!(event.target instanceof Element)) {
        return
      }

      if (event.target.closest('[data-audio-control]')) {
        return
      }

      if (event.target.closest('button, [role="button"], input[type="radio"]')) {
        playSound('click')
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat) {
        return
      }

      unlockAudio()

      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element) {
        if (
          !event.target.closest('[data-audio-control]') &&
          event.target.closest('button, [role="button"]')
        ) {
          playSound('click')
        }
      }
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown, true)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeyDown, true)
      syncBackgroundMusic(false, false, 0, null)
    }
  }, [])

  return null
}
