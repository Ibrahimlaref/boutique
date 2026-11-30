import { createJSONStorage, type StateStorage } from 'zustand/middleware'

/** localStorage that never throws (private mode, blocked storage, SSR/tests). */
const safeLocal: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      /* ignore */
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      /* ignore */
    }
  },
}

export const safeStorage = createJSONStorage(() => safeLocal)
