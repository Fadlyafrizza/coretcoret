import type { PlayerSession } from '../../shared/api/types'
import { usePlayerSession } from './session.store'

export function rememberPlayerSession(session: PlayerSession): void {
  usePlayerSession.getState().saveSession(session)
}

export function forgetPlayerRoom(): void {
  usePlayerSession.getState().clearRoom()
}
