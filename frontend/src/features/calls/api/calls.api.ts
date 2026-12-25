import { apiClient } from '../../../shared/api/http'
import type { MediaSessionData } from '../types/webrtc'

export async function fetchMediaSession(code: string): Promise<MediaSessionData> {
  const response = await apiClient.get<{ data: MediaSessionData }>(
    `/rooms/${code}/media-session`,
  )

  return response.data.data
}
