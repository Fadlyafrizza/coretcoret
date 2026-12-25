import { useAudioStore, type AudioScene } from './audio.store'

export type SoundEffect =
  | 'phaseStart'
  | 'comment'
  | 'playerJoined'
  | 'playerLeft'
  | 'rating'
  | 'ratingsComplete'
  | 'tick'
  | 'timeUp'
  | 'win'
  | 'click'
  | 'error'
  | 'drawing'
  | 'success'

type SoundFile = { file: string; cooldownMs?: number }

const effects: Record<SoundEffect, SoundFile> = {
  phaseStart: { file: 'bong_001.ogg' },
  comment: { file: 'select_004.ogg', cooldownMs: 450 },
  playerJoined: { file: 'open_002.ogg', cooldownMs: 300 },
  playerLeft: { file: 'close_002.ogg', cooldownMs: 300 },
  rating: { file: 'drop_001.ogg', cooldownMs: 250 },
  ratingsComplete: { file: 'confirmation_001.ogg' },
  tick: { file: 'tick_001.ogg', cooldownMs: 180 },
  timeUp: { file: 'error_008.ogg' },
  win: { file: 'confirmation_004.ogg' },
  click: { file: 'glass_002.ogg', cooldownMs: 90 },
  error: { file: 'error_002.ogg', cooldownMs: 250 },
  drawing: { file: 'confirmation_001.ogg', cooldownMs: 250 },
  success: { file: 'confirmation_002.ogg', cooldownMs: 250 },
}

const ambientTracks: Record<AudioScene, string> = {
  lobby: 'calm_loop_relaxing.mp3',
  drawing: 'calm_loop_relaxing.mp3',
  judging: 'calm_loop_relaxing.mp3',
  results: 'calm_loop_relaxing.mp3',
}

const ambientSceneGain: Record<AudioScene, number> = {
  lobby: 0.75,
  drawing: 1,
  judging: 0.55,
  results: 0.9,
}

const lastPlayedAt = new Map<SoundEffect, number>()
const preloadedEffects = new Map<SoundEffect, HTMLAudioElement>()
let backgroundMusic: HTMLAudioElement | null = null

export function playSound(effect: SoundEffect): void {
  const { enabled, unlocked, sfxVolume } = useAudioStore.getState()

  if (!enabled || !unlocked || sfxVolume <= 0) {
    return
  }

  const now = Date.now()
  const config = effects[effect]
  const previousPlay = lastPlayedAt.get(effect) ?? 0

  if (config.cooldownMs && now - previousPlay < config.cooldownMs) {
    return
  }

  lastPlayedAt.set(effect, now)

  const source = preloadedEffects.get(effect)
  const audio = source
    ? source.cloneNode() as HTMLAudioElement
    : new Audio(`/Audio/${config.file}`)
  audio.preload = 'auto'
  audio.volume = Math.min(1, Math.max(0, sfxVolume))
  void audio.play().catch(() => {})
}

export function syncBackgroundMusic(
  enabled: boolean,
  unlocked: boolean,
  volume: number,
  scene: AudioScene | null,
): void {
  if (!enabled || !unlocked || !scene || volume <= 0) {
    backgroundMusic?.pause()
    backgroundMusic = null

    return
  }

  const sceneVolume = volume * ambientSceneGain[scene]

  if (backgroundMusic) {
    backgroundMusic.volume = Math.min(1, Math.max(0, sceneVolume))
    return
  }

  backgroundMusic = new Audio(`/Audio/${ambientTracks[scene]}`)
  backgroundMusic.loop = true
  backgroundMusic.preload = 'auto'
  backgroundMusic.volume = Math.min(1, Math.max(0, sceneVolume))
  void backgroundMusic.play().catch(() => {})
}

export function unlockAudio(): void {
  const state = useAudioStore.getState()
  state.setUnlocked(true)

  for (const [effect, config] of Object.entries(effects) as [SoundEffect, SoundFile][]) {
    if (preloadedEffects.has(effect)) continue
    const audio = new Audio(`/Audio/${config.file}`)
    audio.preload = 'auto'
    audio.load()
    preloadedEffects.set(effect, audio)
  }

  syncBackgroundMusic(state.enabled, true, state.bgmVolume, state.scene)
}
