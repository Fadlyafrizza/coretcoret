import axios from 'axios'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from './types'
import { usePlayerSession } from '../../features/session/session.store'
import { env } from '../config/env'

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
})

apiClient.interceptors.request.use((config) => {
  const token = usePlayerSession.getState().playerToken

  if (token) {
    config.headers.set('X-Player-Token', token)
  }

  return config
})

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const firstFieldError = error.response?.data.errors
      ? Object.values(error.response.data.errors).flat()[0]
      : undefined

    return firstFieldError ?? error.response?.data.message ?? 'Coba lagi.'
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Terjadi kesalahan.'
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

export function isApiError(error: unknown): error is AxiosError<ApiErrorResponse> {
  return axios.isAxiosError(error)
}
