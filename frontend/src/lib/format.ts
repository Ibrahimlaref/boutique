import i18n from '@/i18n'

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
// Intl uses narrow/no-break spaces as thousands separator; normalise to a plain space
const NBSP = new RegExp('[\\u202f\\u00a0]', 'g')

/** 6500 -> "6 500 DA" (fr) or "6 500 دج" (ar). Latin digits in both, as is common in Algeria. */
export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const unit = i18n.language?.startsWith('ar') ? 'دج' : 'DA'
  return `${nf.format(value).replace(NBSP, ' ')} ${unit}`
}

export function formatDate(value: string | Date, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) {
  const locale = i18n.language?.startsWith('ar') ? 'ar-DZ-u-nu-latn' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, opts).format(new Date(value))
}

export function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, '')
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : phone
}
