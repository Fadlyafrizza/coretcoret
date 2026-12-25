import { apiClient } from '../../shared/api/http'

export interface AccountUser {
  id: number
  name: string
  email: string
  email_verified: boolean
  avatar_url: string | null
}

export interface AccountStats {
  rooms_created: number
  games_played: number
  games_won: number
  total_score: number
  drawings_submitted: number
}

export interface AccountHistoryEntry {
  room_code: string
  played_at: string | null
  rounds_played: number
  score: number
  place: number
}

interface Envelope<T> {
  data: T
}

async function ensureCsrfCookie(): Promise<void> {
  const apiRoot = apiClient.defaults.baseURL?.replace(/\/api\/?$/, '') ?? ''
  await apiClient.get('/sanctum/csrf-cookie', { baseURL: apiRoot })
}

export async function getAccount(): Promise<AccountUser> {
  const response = await apiClient.get<Envelope<AccountUser>>('/auth/me')
  return response.data.data
}

export async function registerAccount(input: {
  name: string
  email: string
  password: string
  password_confirmation: string
}): Promise<AccountUser> {
  await ensureCsrfCookie()
  const response = await apiClient.post<{ user: AccountUser }>('/auth/register', input)
  return response.data.user
}

export async function loginAccount(input: {
  email: string
  password: string
  remember: boolean
}): Promise<{ user: AccountUser; guest_player_linked: boolean }> {
  await ensureCsrfCookie()
  const response = await apiClient.post<{ user: AccountUser; guest_player_linked: boolean }>('/auth/login', input)
  return response.data
}

export async function logoutAccount(): Promise<void> {
  await apiClient.post('/auth/logout')
}

export async function requestVerificationEmail(): Promise<void> {
  await apiClient.post('/auth/email/verification-notification')
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiClient.post('/auth/forgot-password', { email })
}

export async function resetPassword(input: {
  email: string
  token: string
  password: string
  password_confirmation: string
}): Promise<void> {
  await apiClient.post('/auth/reset-password', input)
}

export async function updateAccountProfile(name: string): Promise<AccountUser> {
  const response = await apiClient.patch<Envelope<AccountUser>>('/account/profile', { name })
  return response.data.data
}

export async function uploadAccountAvatar(file: File): Promise<AccountUser> {
  const body = new FormData()
  body.append('avatar', file)
  const response = await apiClient.post<Envelope<AccountUser>>('/account/avatar', body)
  return response.data.data
}

export async function deleteAccountAvatar(): Promise<void> {
  await apiClient.delete('/account/avatar')
}

export async function linkActiveGuest(): Promise<void> {
  await apiClient.post('/account/link-guest-player')
}

export async function updatePassword(input: {
  current_password: string
  password: string
  password_confirmation: string
}): Promise<void> {
  await apiClient.patch('/account/password', input)
}

export async function getAccountStats(): Promise<AccountStats> {
  const response = await apiClient.get<Envelope<AccountStats>>('/account/stats')
  return response.data.data
}

export async function getAccountHistory(): Promise<AccountHistoryEntry[]> {
  const response = await apiClient.get<Envelope<AccountHistoryEntry[]>>('/account/history')
  return response.data.data
}
