import { Heart, Menu, Moon, Search, ShoppingBag, Sun, SunMoon, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'

import { useSite } from '@/features/content/api'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { LANGS } from '@/i18n'
import { cn } from '@/lib/cn'
import { formatPrice } from '@/lib/format'
import { useAuth } from '@/stores/auth'
import { cartCount, cartSubtotal, useCart } from '@/stores/cart'
import { usePrefs, useUi, type ThemePref } from '@/stores/ui'

export const NAV = [
  { to: '/', key: 'common.home', end: true },
  { to: '/boutique', key: 'common.shop' },
  { to: '/a-propos', key: 'common.about' },
  { to: '/contact', key: 'common.contact' },
  { to: '/echange-reclamation', key: 'common.claims' },
] as const

export function AnnouncementBar() {
  const { data } = useSite()
  const text = data?.settings?.announcement
  if (!text) return null
  const parts = text.split('·').map((s) => s.trim())
  return (
    <div className="bg-ink text-bg">
      <div className="container-page flex h-9 items-center justify-center gap-6 overflow-hidden text-xs font-medium tracking-wide">
        {parts.map((p, i) => (
          <span key={i} className={cn('whitespace-nowrap', i > 0 && 'hidden sm:inline')}>
            {i > 0 && <span className="me-6 opacity-40">✦</span>}
            {p}
          </span>
        ))}
      </div>
    </div>
  )
}

export function Logo({ className }: { className?: string }) {
  const { data } = useSite()
  const name = data?.settings.brand_name ?? 'Maison Pas'
  return (
    <Link to="/" dir="auto" className={cn('font-display text-2xl tracking-tight md:text-[1.7rem]', className)} aria-label={name}>
      {name}
      <span className="text-accent">.</span>
    </Link>
  )
}

export function LangSwitch({ className }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const current = i18n.language?.startsWith('ar') ? 'ar' : 'fr'
  const other = LANGS.find((l) => l.code !== current)!
  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(other.code)}
      className={cn('grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-bold hover:bg-sand', className)}
      aria-label={`${t('common.language')}: ${other.label}`}
      title={other.label}
      lang={other.code}
    >
      {other.short}
    </button>
  )
}

const THEME_ORDER: ThemePref[] = ['system', 'light', 'dark']
export function ThemeToggle() {
  const { t } = useTranslation()
  const theme = usePrefs((s) => s.theme)
  const setTheme = usePrefs((s) => s.setTheme)
  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : SunMoon
  const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % 3]
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="hidden size-10 place-items-center rounded-full hover:bg-sand md:grid"
      aria-label={`${t('common.theme')}: ${t(`common.${theme}`)}`}
      title={t(`common.${theme}`)}
    >
      <Icon className="size-[18px]" />
    </button>
  )
}

export function Header() {
  const { t } = useTranslation()
  const open = useUi((s) => s.open)
  const lines = useCart((s) => s.lines)
  const user = useAuth((s) => s.user)
  const { ids } = useWishlist()
  const count = cartCount(lines)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const iconBtn = 'relative grid size-10 place-items-center rounded-full hover:bg-sand transition'

  return (
    <header className={cn('sticky top-0 z-40 border-b transition-all', scrolled ? 'border-line bg-bg/85 backdrop-blur-lg' : 'border-transparent bg-bg')}>
      <div className="container-page flex h-16 items-center gap-2 md:h-20">
        <button className={cn(iconBtn, 'xl:hidden')} onClick={() => open('menu')} aria-label={t('common.menu')}>
          <Menu className="size-5" />
        </button>

        <Logo className="whitespace-nowrap max-xl:absolute max-xl:left-1/2 max-xl:-translate-x-1/2" />

        <nav className="ms-8 hidden items-center gap-1 xl:flex" aria-label="main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item}
              className={({ isActive }) =>
                cn('whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition hover:bg-sand', isActive ? 'text-ink' : 'text-ink-soft')
              }
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-0.5">
          <button
            onClick={() => open('search')}
            className="hidden h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm whitespace-nowrap text-muted transition hover:border-ink xl:flex xl:w-56"
          >
            <Search className="size-4" />
            {t('common.searchPlaceholder')}
          </button>
          <button className={cn(iconBtn, 'xl:hidden')} onClick={() => open('search')} aria-label={t('common.search')}>
            <Search className="size-5" />
          </button>
          <LangSwitch className="hidden sm:grid" />
          <ThemeToggle />
          <Link to={user ? '/compte' : '/connexion'} className={cn(iconBtn, 'hidden sm:grid')} aria-label={t('common.account')}>
            <User className="size-5" />
          </Link>
          <Link to="/favoris" className={cn(iconBtn, 'hidden sm:grid')} aria-label={t('common.wishlist')}>
            <Heart className="size-5" />
            {ids.length > 0 && <span className="absolute end-1 top-1 size-2 rounded-full bg-accent" />}
          </Link>
          <button onClick={() => open('cart')} className="relative flex h-10 items-center gap-2 rounded-full px-2.5 hover:bg-sand" aria-label={`${t('common.cart')} (${count})`}>
            <ShoppingBag className="size-5" />
            <span className="hidden text-sm font-semibold whitespace-nowrap tabular-nums xl:inline">{formatPrice(cartSubtotal(lines))}</span>
            {count > 0 && (
              <span className="absolute -top-0.5 end-0 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink xl:static xl:min-w-6 xl:py-0.5">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
