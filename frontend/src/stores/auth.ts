import { create } from 'zustand'

import type { User } from '@/api/types'

interface AuthState {
  /** Access token lives in memory only; the refresh token is an httpOnly cookie. */
  access: string | null
  user: User | null
  /** true once the initial silent refresh has finished */
  ready: boolean
  setSession: (access: string, user: User) => void
  setUser: (user: User) => void
  clear: () => void
  markReady: () => void
}

export const useAuth = create<AuthState>((set) => ({
  access: null,
  user: null,
  ready: false,
  setSession: (access, user) => set({ access, user }),
  setUser: (user) => set({ user }),
  clear: () => set({ access: null, user: null }),
  markReady: () => set({ ready: true }),
}))
