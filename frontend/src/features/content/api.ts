import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { api } from '@/api/endpoints'

/** Query keys include the language so translated content refetches on switch. */
export function useLangKey() {
  const { i18n } = useTranslation()
  return i18n.language?.startsWith('ar') ? 'ar' : 'fr'
}

export function useSite() {
  const lang = useLangKey()
  return useQuery({ queryKey: ['site', lang], queryFn: api.site, staleTime: 5 * 60_000 })
}

export function useCategories() {
  const lang = useLangKey()
  return useQuery({ queryKey: ['categories', lang], queryFn: api.categories, staleTime: 5 * 60_000 })
}

export function useWilayas() {
  const lang = useLangKey()
  return useQuery({ queryKey: ['wilayas', lang], queryFn: api.wilayas, staleTime: 30 * 60_000 })
}

export function useCommunes(wilayaId: number | null | undefined) {
  const lang = useLangKey()
  return useQuery({
    queryKey: ['communes', wilayaId, lang],
    queryFn: () => api.communes(wilayaId!),
    enabled: !!wilayaId,
    staleTime: 30 * 60_000,
  })
}
