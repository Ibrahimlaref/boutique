import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { safeStorage } from './storage'

type Panel = 'cart' | 'search' | 'menu' | null

interface UiState {
  panel: Panel
  open: (panel: Exclude<Panel, null>) => void
  close: () => void
}

export const useUi = create<UiState>((set) => ({
  panel: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
}))

export type ThemePref = 'light' | 'dark' | 'system'

interface PrefsState {
  theme: ThemePref
  recentlyViewed: string[]
  /** last wilaya chosen anywhere (estimator, checkout) */
  wilayaId: number | null
  setWilaya: (id: number | null) => void
  setTheme: (t: ThemePref) => void
  pushRecent: (slug: string) => void
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      theme: 'system',
      recentlyViewed: [],
      wilayaId: null,
      setWilaya: (wilayaId) => set({ wilayaId }),
      setTheme: (theme) => set({ theme }),
      pushRecent: (slug) =>
        set((s) => ({ recentlyViewed: [slug, ...s.recentlyViewed.filter((x) => x !== slug)].slice(0, 12) })),
    }),
    { name: 'mp-prefs', storage: safeStorage },
  ),
)

export function applyTheme(theme: ThemePref) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}
