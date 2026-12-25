const AUDIO_CONSTRAINTS: MediaStreamConstraints['audio'] = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

const VIDEO_CONSTRAINTS: MediaStreamConstraints['video'] = {
  width: { ideal: 640 },
  height: { ideal: 360 },
  frameRate: { ideal: 20, max: 24 },
  facingMode: 'user',
}

function ensureMediaSupport(): void {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    throw new Error('Browser ini tidak mendukung akses kamera & mikrofon.')
  }
}

async function acquireTrack(kind: 'audio' | 'video'): Promise<MediaStreamTrack> {
  ensureMediaSupport()

  const stream = await navigator.mediaDevices.getUserMedia(
    kind === 'audio' ? { audio: AUDIO_CONSTRAINTS, video: false } : { audio: false, video: VIDEO_CONSTRAINTS },
  )
  const [track] = stream.getTracks()

  if (!track) {
    stream.getTracks().forEach((item) => item.stop())
    throw new Error(kind === 'audio' ? 'Mikrofon tidak ditemukan.' : 'Kamera tidak ditemukan.')
  }

  return track
}

export function acquireAudioTrack(): Promise<MediaStreamTrack> {
  return acquireTrack('audio')
}

export function acquireVideoTrack(): Promise<MediaStreamTrack> {
  return acquireTrack('video')
}

export function describeMediaError(error: unknown, kind: 'mic' | 'cam'): string {
  const label = kind === 'mic' ? 'mikrofon' : 'kamera'
  const labelTitle = kind === 'mic' ? 'Mikrofon' : 'Kamera'

  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return `Izin ${label} ditolak. Aktifkan izin ${label} di pengaturan browser lalu coba lagi.`
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return `${labelTitle} tidak ditemukan di perangkat ini.`
      case 'NotReadableError':
      case 'TrackStartError':
        return `${labelTitle} sedang dipakai aplikasi lain atau tidak bisa dibuka.`
      case 'OverconstrainedError':
        return `${labelTitle} tidak mendukung kualitas yang diminta.`
      case 'AbortError':
        return `Akses ${label} dibatalkan. Coba lagi.`
      default:
        return `Gagal mengakses ${label}: ${error.message || error.name}.`
    }
  }

  if (error instanceof Error) {
    return error.message
  }

  return `Gagal mengakses ${label}.`
}
