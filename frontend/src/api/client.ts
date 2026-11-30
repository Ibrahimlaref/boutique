import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

import i18n from '@/i18n'
import { useAuth } from '@/stores/auth'

import type { AuthResponse } from './types'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  withCredentials: true, // refresh-token cookie
})

http.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', i18n.language?.startsWith('ar') ? 'ar' : 'fr')
  const token = useAuth.getState().access
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

let refreshing: Promise<string | null> | null = null

/** Exchange the httpOnly refresh cookie for a new access token (deduplicated). */
export function refreshSession(): Promise<string | null> {
  refreshing ??= http
    .post<AuthResponse>('/auth/refresh/', null, { _skipAuthRetry: true } as never)
    .then(({ data }) => {
      useAuth.getState().setSession(data.access, data.user)
      return data.access
    })
    .catch(() => {
      useAuth.getState().clear()
      return null
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean; _skipAuthRetry?: boolean }

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetryConfig | undefined
  const hadSession = !!useAuth.getState().access
  if (error.response?.status === 401 && config && !config._retried && !config._skipAuthRetry && hadSession) {
    config._retried = true
    const token = await refreshSession()
    if (token) return http(config)
  }
  return Promise.reject(error)
})

/** Turn a DRF error payload into a flat, human-readable message. */
export function apiErrorMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  if (!axios.isAxiosError(error)) return fallback
  if (error.response?.status === 429) return i18n.t('errors.throttled')
  const data = error.response?.data as unknown
  const flatten = (v: unknown): string[] => {
    if (typeof v === 'string') return [v]
    if (Array.isArray(v)) return v.flatMap(flatten)
    if (v && typeof v === 'object') return Object.values(v).flatMap(flatten)
    return []
  }
  const msgs = flatten(data)
  return msgs.length ? msgs.join(' ') : error.message || fallback
}

/** Field errors from a 400 response, e.g. { phone: 'Numéro invalide' }. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) return {}
  const data = error.response.data as Record<string, unknown>
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(data ?? {})) {
    out[k] = Array.isArray(v) ? v.map(String).join(' ') : String(v)
  }
  return out
}
