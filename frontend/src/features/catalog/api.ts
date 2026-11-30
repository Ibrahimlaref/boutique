import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { api, type ProductQuery } from '@/api/endpoints'
import { useLangKey } from '@/features/content/api'

export function useProducts(params: ProductQuery, opts: { enabled?: boolean } = {}) {
  const lang = useLangKey()
  return useQuery({
    queryKey: ['products', params, lang],
    queryFn: () => api.products(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    ...opts,
  })
}

export function useProduct(slug: string | undefined) {
  const lang = useLangKey()
  return useQuery({ queryKey: ['product', slug, lang], queryFn: () => api.product(slug!), enabled: !!slug })
}

export function useRelated(slug: string | undefined) {
  const lang = useLangKey()
  return useQuery({ queryKey: ['related', slug, lang], queryFn: () => api.related(slug!), enabled: !!slug, staleTime: 5 * 60_000 })
}

export function useNeighbors(slug: string | undefined) {
  const lang = useLangKey()
  return useQuery({ queryKey: ['neighbors', slug, lang], queryFn: () => api.neighbors(slug!), enabled: !!slug, staleTime: 5 * 60_000 })
}

export function useColors() {
  const lang = useLangKey()
  return useQuery({ queryKey: ['colors', lang], queryFn: api.colors, staleTime: 30 * 60_000 })
}

export function useSizes() {
  return useQuery({ queryKey: ['sizes'], queryFn: api.sizes, staleTime: 30 * 60_000 })
}
