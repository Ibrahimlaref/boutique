import type { TFunction } from 'i18next'
import { z } from 'zod'

export function normalizePhone(value: string): string {
  let d = value.replace(/\D/g, '')
  if (d.startsWith('213') && d.length === 12) d = '0' + d.slice(3)
  return d
}

export const isAlgerianMobile = (value: string) => /^0[5-7]\d{8}$/.test(normalizePhone(value))

/** Schemas are built with the current `t` so messages follow the active language. */
export const phoneField = (t: TFunction) =>
  z.string().trim().refine(isAlgerianMobile, { message: t('errors.phone') })

export const requiredText = (t: TFunction, min = 1) =>
  z.string().trim().min(min, { message: min > 1 ? t('errors.minLength', { count: min }) : t('errors.required') })
