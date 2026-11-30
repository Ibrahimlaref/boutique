import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiErrorMessage, http } from '@/api/client'
import type { DashboardStats, Paginated } from '@/api/types'

const BASE = '/dashboard'

export const dash = {
  stats: () => http.get<DashboardStats>(`${BASE}/stats/`).then((r) => r.data),
  list: <T>(resource: string, params?: object) => http.get<T>(`${BASE}/${resource}/`, { params }).then((r) => r.data),
  get: <T>(resource: string, id: number | string) => http.get<T>(`${BASE}/${resource}/${id}/`).then((r) => r.data),
  create: <T>(resource: string, body: unknown) => http.post<T>(`${BASE}/${resource}/`, body).then((r) => r.data),
  update: <T>(resource: string, id: number | string, body: unknown) => http.patch<T>(`${BASE}/${resource}/${id}/`, body).then((r) => r.data),
  remove: (resource: string, id: number | string) => http.delete(`${BASE}/${resource}/${id}/`).then((r) => r.data),
  action: <T>(path: string, body?: unknown) => http.post<T>(`${BASE}/${path}`, body).then((r) => r.data),
}

/** Paginated list (orders, products…) */
export function usePaged<T>(resource: string, params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['dash', resource, params],
    queryFn: () => dash.list<Paginated<T>>(resource, params),
    placeholderData: keepPreviousData,
  })
}

/** Unpaginated list (categories, wilayas, slides…) */
export function useAll<T>(resource: string) {
  return useQuery({ queryKey: ['dash', resource], queryFn: () => dash.list<T[]>(resource) })
}

/** Create / update / delete with automatic invalidation and toasts. */
export function useCrud<T = unknown>(resource: string) {
  const qc = useQueryClient()
  const done = (msg: string) => () => {
    qc.invalidateQueries({ queryKey: ['dash', resource] })
    qc.invalidateQueries({ queryKey: ['dash-stats'] })
    // storefront caches (content, categories…) refresh after staff edits
    for (const k of ['site', 'categories', 'colors', 'sizes', 'products']) qc.invalidateQueries({ queryKey: [k] })
    toast.success(msg)
  }
  const fail = (e: unknown) => toast.error(apiErrorMessage(e))
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number | string; body: unknown }) =>
        id ? dash.update<T>(resource, id, body) : dash.create<T>(resource, body),
      onSuccess: done('Enregistré'),
      onError: fail,
    }),
    remove: useMutation({ mutationFn: (id: number | string) => dash.remove(resource, id), onSuccess: done('Supprimé'), onError: fail }),
  }
}

/** Build multipart form data when a file is present, JSON otherwise. */
export function toBody(values: Record<string, unknown>): FormData | Record<string, unknown> {
  const hasFile = Object.values(values).some((v) => v instanceof File)
  if (!hasFile) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(values)) if (v !== undefined) out[k] = v
    return out
  }
  const fd = new FormData()
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null) continue
    if (v instanceof File) fd.append(k, v)
    else if (typeof v === 'object') fd.append(k, JSON.stringify(v))
    else fd.append(k, String(v))
  }
  return fd
}
