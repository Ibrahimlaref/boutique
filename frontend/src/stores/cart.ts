import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { safeStorage } from './storage'

export interface CartLine {
  variantId: number
  productId: number
  slug: string
  name: string
  image: string | null
  colorName?: string
  sizeLabel?: string
  /** display price only; the server always recomputes it */
  unitPrice: number
  quantity: number
  maxStock: number
}

export const MAX_QTY = 10

interface CartState {
  lines: CartLine[]
  add: (line: CartLine) => void
  setQuantity: (variantId: number, quantity: number) => void
  remove: (variantId: number) => void
  clear: () => void
  syncStock: (stock: Record<number, number>) => void
}

const clampQty = (q: number, max: number) => Math.max(1, Math.min(q, max, MAX_QTY))

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line) =>
        set((s) => {
          const existing = s.lines.find((l) => l.variantId === line.variantId)
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.variantId === line.variantId
                  ? { ...l, ...line, quantity: clampQty(l.quantity + line.quantity, line.maxStock) }
                  : l,
              ),
            }
          }
          return { lines: [...s.lines, { ...line, quantity: clampQty(line.quantity, line.maxStock) }] }
        }),
      setQuantity: (variantId, quantity) =>
        set((s) => ({
          lines: s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clampQty(quantity, l.maxStock) } : l)),
        })),
      remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
      clear: () => set({ lines: [] }),
      syncStock: (stock) =>
        set((s) => ({
          lines: s.lines.map((l) => (l.variantId in stock ? { ...l, maxStock: stock[l.variantId] } : l)),
        })),
    }),
    { name: 'mp-cart', storage: safeStorage, version: 1 },
  ),
)

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0)
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0)
export const toApiItems = (lines: { variantId: number; quantity: number }[]) =>
  lines.map((l) => ({ variant: l.variantId, quantity: l.quantity }))
