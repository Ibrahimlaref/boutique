import { useEffect, useState } from 'react'

import { useSite } from '@/features/content/api'

/** Set <title> and meta description for the current page. */
export function usePageMeta(title?: string, description?: string) {
  const { data } = useSite()
  const brand = data?.settings.brand_name ?? 'Boutique'
  useEffect(() => {
    document.title = title ? `${title} · ${brand}` : `${brand} — ${data?.settings.tagline ?? ''}`
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description.slice(0, 160))
    }
  }, [title, description, brand, data?.settings.tagline])
}

export function useDebounced<T>(value: T, delay = 250): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return v
}

export function useLockBody(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [locked])
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export function whatsappLink(number: string | undefined, text: string) {
  const digits = (number ?? '').replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
