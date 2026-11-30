import { act } from '@testing-library/react'

import type { ProductDetail } from '@/api/types'
import { defaultColor, findVariant, imagesForColor, stockFor } from '@/features/product/variants'
import i18n from '@/i18n'
import { formatPhone, formatPrice } from '@/lib/format'
import { isAlgerianMobile, normalizePhone } from '@/lib/validation'
import { cartCount, cartSubtotal, useCart } from '@/stores/cart'

const product = {
  id: 1,
  color_options: [
    { id: 1, name: 'Noir', hex: '#000' },
    { id: 2, name: 'Camel', hex: '#b07a4a' },
  ],
  size_options: [
    { id: 10, label: '37' },
    { id: 11, label: '38' },
  ],
  variants: [
    { id: 100, sku: 'A-NOI-37', color: 1, size: 10, stock: 0, price: 5000 },
    { id: 101, sku: 'A-NOI-38', color: 1, size: 11, stock: 0, price: 5000 },
    { id: 102, sku: 'A-CAM-37', color: 2, size: 10, stock: 3, price: 5000 },
  ],
  images: [
    { id: 1, image: '/a.webp', alt: '', color: 1 },
    { id: 2, image: '/b.webp', alt: '', color: 2 },
    { id: 3, image: '/c.webp', alt: '', color: null },
  ],
} as unknown as ProductDetail

describe('variant selection', () => {
  it('defaults to the first colour with stock', () => {
    expect(defaultColor(product)).toBe(2)
  })
  it('needs both colour and size before resolving a variant', () => {
    expect(findVariant(product, 2, null)).toBeUndefined()
    expect(findVariant(product, 2, 10)?.sku).toBe('A-CAM-37')
  })
  it('sums stock per colour / size', () => {
    expect(stockFor(product, 1, null)).toBe(0)
    expect(stockFor(product, null, 10)).toBe(3)
  })
  it('shows images of the colour plus neutral ones', () => {
    expect(imagesForColor(product, 2).map((i) => i.id)).toEqual([2, 3])
  })
})

describe('formatting & validation', () => {
  it('formats prices in DA / دج', async () => {
    await i18n.changeLanguage('fr')
    expect(formatPrice(6500)).toBe('6 500 DA')
    await i18n.changeLanguage('ar')
    expect(formatPrice(12000)).toBe('12 000 دج')
    await i18n.changeLanguage('fr')
  })
  it('normalises Algerian phone numbers', () => {
    expect(normalizePhone('+213 550 12 34 56')).toBe('0550123456')
    expect(isAlgerianMobile('0661 22 33 44')).toBe(true)
    expect(isAlgerianMobile('0450123456')).toBe(false)
    expect(formatPhone('0550123456')).toBe('0550 12 34 56')
  })
})

describe('cart store', () => {
  beforeEach(() => act(() => useCart.getState().clear()))
  const line = { variantId: 7, productId: 1, slug: 's', name: 'Boot', image: null, unitPrice: 5000, quantity: 2, maxStock: 3 }

  it('merges lines and clamps to stock', () => {
    act(() => {
      useCart.getState().add(line)
      useCart.getState().add(line)
    })
    const { lines } = useCart.getState()
    expect(lines).toHaveLength(1)
    expect(lines[0].quantity).toBe(3)
    expect(cartCount(lines)).toBe(3)
    expect(cartSubtotal(lines)).toBe(15000)
  })
  it('updates stock limits from the server', () => {
    act(() => {
      useCart.getState().add(line)
      useCart.getState().syncStock({ 7: 1 })
      useCart.getState().setQuantity(7, 5)
    })
    expect(useCart.getState().lines[0].quantity).toBe(1)
  })
})
