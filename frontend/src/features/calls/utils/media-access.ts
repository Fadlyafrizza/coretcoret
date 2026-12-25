import type { Room } from '../../../shared/api/types'

export interface MediaAccess {
  allowed: boolean
  lockReason: string | null
}

export function resolveMediaAccess(room: Room | undefined): MediaAccess {
  if (!room) {
    return { allowed: false, lockReason: null }
  }

  if (room.status === 'waiting' || room.status === 'finished') {
    return { allowed: true, lockReason: null }
  }

  const phase = room.round?.phase

  if (phase === 'judging') {
    return { allowed: true, lockReason: null }
  }

  if (phase === 'drawing') {
    return room.allow_call_during_drawing
      ? { allowed: true, lockReason: null }
      : {
          allowed: false,
          lockReason: 'Kamera & mic dimatikan saat fase menggambar. Akan aktif lagi saat menilai.',
        }
  }

  return {
    allowed: false,
    lockReason: 'Kamera & mic aktif lagi saat ronde masuk fase menilai.',
  }
}
