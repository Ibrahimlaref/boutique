import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { api } from '@/api/endpoints'
import { useAuth } from '@/stores/auth'
import { useWishlistStore } from '@/stores/wishlist'

/** One API for guests (localStorage ids) and customers (server wishlist). */
export function useWishlist() {
  const { t } = useTranslation()
  const loggedIn = !!useAuth((s) => s.user)
  const qc = useQueryClient()
  const guestIds = useWishlistStore((s) => s.ids)
  const toggleGuest = useWishlistStore((s) => s.toggle)

  const server = useQuery({ queryKey: ['wishlist'], queryFn: api.wishlist, enabled: loggedIn, staleTime: 60_000 })
  const ids = loggedIn ? (server.data ?? []).map((p) => p.id) : guestIds

  const mutation = useMutation({
    mutationFn: async ({ id, add }: { id: number; add: boolean }) => (add ? api.wishlistAdd([id]) : api.wishlistRemove(id)),
    onSettled: () => qc.invalidateQueries({ queryKey: ['wishlist'] }),
  })

  const toggle = useCallback(
    (id: number) => {
      const add = !ids.includes(id)
      if (loggedIn) mutation.mutate({ id, add })
      else toggleGuest(id)
      toast.success(add ? t('product.addedToWishlist') : t('product.removedFromWishlist'))
    },
    [ids, loggedIn, mutation, toggleGuest, t],
  )

  return { ids, has: (id: number) => ids.includes(id), toggle, products: server.data, loading: server.isLoading }
}

/** After login: push guest favourites to the account, then clear them locally. */
export async function mergeGuestWishlist() {
  const { ids, setIds } = useWishlistStore.getState()
  if (!ids.length) return
  try {
    await api.wishlistAdd(ids)
    setIds([])
  } catch {
    /* keep local ids, try next time */
  }
}
