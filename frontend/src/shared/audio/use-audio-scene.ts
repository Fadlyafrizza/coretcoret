import { useEffect } from 'react'
import { useAudioStore, type AudioScene } from './audio.store'

export function useAudioScene(scene: AudioScene | null): void {
  const setScene = useAudioStore((state) => state.setScene)

  useEffect(() => {
    setScene(scene)

    return () => {
      if (useAudioStore.getState().scene === scene) {
        setScene(null)
      }
    }
  }, [scene, setScene])
}
