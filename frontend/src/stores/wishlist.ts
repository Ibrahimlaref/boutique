import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { safeStorage } from './storage'

/** Guest wishlist (product ids). Merged into the account on login. */
interface WishlistState {
  ids: number[]
  setIds: (ids: number[]) => void
  toggle: (id: number) => boolean
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      setIds: (ids) => set({ ids }),
      toggle: (id) => {
        const has = get().ids.includes(id)
        set({ ids: has ? get().ids.filter((x) => x !== id) : [id, ...get().ids] })
        return !has
      },
    }),
    { name: 'mp-wishlist', storage: safeStorage },
  ),
)
