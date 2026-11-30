import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import ar from './ar'
import fr from './fr'

export const LANGS = [
  { code: 'fr', label: 'Français', short: 'FR', dir: 'ltr' },
  { code: 'ar', label: 'العربية', short: 'ع', dir: 'rtl' },
] as const
export type Lang = (typeof LANGS)[number]['code']

const STORAGE_KEY = 'mp-lang'

/** Arabic has 6 plural forms; reuse the "_other" text for the ones we don't spell out. */
function expandArabicPlurals<T extends object>(obj: T): T {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object') out[k] = expandArabicPlurals(v)
    else {
      out[k] = v
      if (k.endsWith('_other')) {
        const base = k.slice(0, -'_other'.length)
        for (const suffix of ['_zero', '_two', '_few', '_many']) {
          if (!((base + suffix) in obj)) out[base + suffix] = v
        }
      }
    }
  }
  return out as T
}

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'fr' || saved === 'ar') return saved
  } catch {
    /* storage blocked */
  }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('ar') ? 'ar' : 'fr'
}

export function applyDocumentLang(lang: string) {
  const meta = LANGS.find((l) => l.code === lang) ?? LANGS[0]
  document.documentElement.lang = meta.code
  document.documentElement.dir = meta.dir
}

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: expandArabicPlurals(ar) } },
  lng: initialLang(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false,
})

applyDocumentLang(i18n.language)
i18n.on('languageChanged', (lng) => {
  applyDocumentLang(lng)
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    /* ignore */
  }
})

export default i18n
