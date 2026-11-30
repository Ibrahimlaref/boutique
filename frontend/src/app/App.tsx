import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'

import { refreshSession } from '@/api/client'
import { useAuth } from '@/stores/auth'
import { applyTheme, usePrefs } from '@/stores/ui'

import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1, staleTime: 30_000 },
  },
})

function useBootstrap() {
  const theme = usePrefs((s) => s.theme)
  useEffect(() => applyTheme(theme), [theme])
  useEffect(() => {
    // restore the session from the httpOnly refresh cookie
    refreshSession().finally(() => useAuth.getState().markReady())
  }, [])
}

export function App() {
  useBootstrap()
  const { i18n } = useTranslation()
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-center" dir={i18n.dir()} richColors closeButton toastOptions={{ className: 'font-sans' }} />
    </QueryClientProvider>
  )
}
