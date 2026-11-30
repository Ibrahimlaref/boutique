import type { ProductDetail, Variant } from '@/api/types'

/** Pure helpers for colour/size selection, unit-tested in variants.test.ts. */

export function findVariant(product: ProductDetail, colorId: number | null, sizeId: number | null): Variant | undefined {
  const needsSize = product.size_options.length > 0
  const needsColor = product.color_options.length > 0
  if ((needsSize && sizeId == null) || (needsColor && colorId == null)) return undefined
  return product.variants.find((v) => (!needsColor || v.color === colorId) && (!needsSize || v.size === sizeId))
}

export function stockFor(product: ProductDetail, colorId: number | null, sizeId: number | null): number {
  return product.variants
    .filter((v) => (colorId == null || v.color === colorId) && (sizeId == null || v.size === sizeId))
    .reduce((n, v) => n + v.stock, 0)
}

/** First colour that has stock (fallback: first colour). */
export function defaultColor(product: ProductDetail): number | null {
  const withStock = product.color_options.find((c) => stockFor(product, c.id, null) > 0)
  return (withStock ?? product.color_options[0])?.id ?? null
}

export function imagesForColor(product: ProductDetail, colorId: number | null) {
  const matching = product.images.filter((img) => img.color === colorId)
  const neutral = product.images.filter((img) => img.color == null)
  const list = [...matching, ...neutral]
  return list.length ? list : product.images
}
