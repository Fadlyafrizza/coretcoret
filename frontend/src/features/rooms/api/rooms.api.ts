import { apiClient } from '../../../shared/api/http'
import type { ApiEnvelope, PlayerSession, Room, RoomResults } from '../../../shared/api/types'

export interface CreateRoomInput {
  nickname: string
  avatar?: string
  background_color?: string
  max_players?: number
  draw_time?: number
  judge_time?: number
  total_rounds?: number
}

export interface JoinRoomInput {
  nickname: string
  avatar?: string
  background_color?: string
}

export async function createRoom(input: CreateRoomInput): Promise<PlayerSession> {
  const response = await apiClient.post<ApiEnvelope<PlayerSession>>('/rooms', input)
  return response.data.data
}

export async function joinRoom(code: string, input: JoinRoomInput): Promise<PlayerSession> {
  const response = await apiClient.post<ApiEnvelope<PlayerSession>>(`/rooms/${code}/join`, input)
  return response.data.data
}

export async function getRoom(code: string): Promise<Room> {
  const response = await apiClient.get<ApiEnvelope<Room>>(`/rooms/${code}`)
  return response.data.data
}

export async function startRoom(code: string): Promise<Room['round']> {
  const response = await apiClient.post<ApiEnvelope<NonNullable<Room['round']>>>(`/rooms/${code}/start`)
  return response.data.data
}

export async function leaveRoom(code: string): Promise<Room> {
  const response = await apiClient.post<ApiEnvelope<Room>>(`/rooms/${code}/leave`)
  return response.data.data
}

export async function reconnectRoom(code: string): Promise<Room> {
  const response = await apiClient.post<ApiEnvelope<Room>>(`/rooms/${code}/reconnect`)
  return response.data.data
}

export async function updatePlayerProfile(
  code: string,
  backgroundColor: string,
): Promise<Room> {
  const response = await apiClient.patch<ApiEnvelope<Room>>(`/rooms/${code}/profile`, {
    background_color: backgroundColor,
  })
  return response.data.data
}

export async function updateRoomSettings(
  code: string,
  allowCallDuringDrawing: boolean,
): Promise<Room> {
  const response = await apiClient.patch<ApiEnvelope<Room>>(`/rooms/${code}/settings`, {
    allow_call_during_drawing: allowCallDuringDrawing,
  })
  return response.data.data
}

export async function getRoomResults(code: string): Promise<RoomResults> {
  const response = await apiClient.get<ApiEnvelope<RoomResults>>(`/rooms/${code}/results`)
  return response.data.data
}
