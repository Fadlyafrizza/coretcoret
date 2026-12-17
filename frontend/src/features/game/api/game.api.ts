import { apiClient } from '../../../shared/api/http'
import type { ApiEnvelope, Comment, Drawing, Rating } from '../../../shared/api/types'

export async function submitDrawing(roomCode: string, image: File): Promise<Drawing> {
  const formData = new FormData()
  formData.append('image', image)

  const response = await apiClient.post<ApiEnvelope<Drawing>>(
    `/rooms/${roomCode}/drawings`,
    formData,
  )

  return response.data.data
}

export async function submitRating(drawingId: number, score: number): Promise<Rating> {
  const response = await apiClient.post<ApiEnvelope<Rating>>(
    `/drawings/${drawingId}/ratings`,
    { score },
  )

  return response.data.data
}

export async function downloadDrawing(drawingId: number): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/drawings/${drawingId}/download`, {
    responseType: 'blob',
  })

  return response.data
}

export async function postComment(drawingId: number, body: string): Promise<Comment> {
  const response = await apiClient.post<ApiEnvelope<Comment>>(
    `/drawings/${drawingId}/comments`,
    { body },
  )

  return response.data.data
}
