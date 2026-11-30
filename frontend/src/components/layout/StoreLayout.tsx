import { MessageCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'

import { useSite } from '@/features/content/api'
import { whatsappLink } from '@/lib/hooks'

import { Footer } from './Footer'
import { AnnouncementBar, Header } from './Header'
import { CartDrawer, MobileMenu, SearchOverlay, useClosePanelsOnNavigate } from './Panels'

function WhatsAppFab() {
  const { data } = useSite()
  const { pathname } = useLocation()
  const number = data?.settings.whatsapp_number
  // the product page has its own sticky bar + WhatsApp CTA
  if (!number || pathname.startsWith('/produit/') || pathname.startsWith('/commande')) return null
  return (
    <a
      href={whatsappLink(number, '')}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-5 end-5 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"
    >
      <MessageCircle className="size-6" />
    </a>
  )
}

export function StoreLayout() {
  const { t } = useTranslation()
  useClosePanelsOnNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">
        {t('common.skip')}
      </a>
      <AnnouncementBar />
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <MobileMenu />
      <SearchOverlay />
      <WhatsAppFab />
      <ScrollRestoration />
    </div>
  )
}
