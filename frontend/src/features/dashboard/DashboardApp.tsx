import { useQuery } from '@tanstack/react-query'
import {
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ShoppingCart,
  Star,
  Tag,
  Tags,
  Truck,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router'

import { api } from '@/api/endpoints'
import { ThemeToggle } from '@/components/layout/Header'
import { cn } from '@/lib/cn'
import { useAuth } from '@/stores/auth'

import { dash } from './api'
import { CatalogSettingsPage } from './pages/CatalogSettings'
import { ContentPage } from './pages/Content'
import { CouponsPage } from './pages/Coupons'
import { CustomersPage } from './pages/Customers'
import { InboxPage } from './pages/Inbox'
import { OrdersPage } from './pages/Orders'
import { OverviewPage } from './pages/Overview'
import { ProductEditorPage } from './pages/ProductEditor'
import { ProductsPage } from './pages/Products'
import { ReviewsPage } from './pages/Reviews'
import { ShippingPage } from './pages/Shipping'

export default function DashboardApp() {
  const { i18n } = useTranslation()
  const { user, clear } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const { data: stats } = useQuery({ queryKey: ['dash-stats'], queryFn: dash.stats, refetchInterval: 60_000 })

  // the dashboard is French and LTR regardless of the storefront language
  useEffect(() => {
    const prev = i18n.language
    if (prev !== 'fr') i18n.changeLanguage('fr')
    return () => {
      if (prev !== 'fr') i18n.changeLanguage(prev)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setOpen(false), [pathname])

  const nav = [
    { to: '/dashboard', end: true, icon: LayoutDashboard, label: "Vue d'ensemble" },
    { to: '/dashboard/commandes', icon: ShoppingCart, label: 'Commandes', badge: stats?.pending_orders },
    { to: '/dashboard/produits', icon: Package, label: 'Produits', badge: stats?.low_stock_variants, badgeTone: 'warn' },
    { to: '/dashboard/catalogue', icon: Tags, label: 'Catégories & attributs' },
    { to: '/dashboard/livraison', icon: Truck, label: 'Livraison' },
    { to: '/dashboard/promotions', icon: Tag, label: 'Codes promo' },
    { to: '/dashboard/avis', icon: Star, label: 'Avis', badge: stats?.pending_reviews },
    { to: '/dashboard/messages', icon: MessageSquare, label: 'Réclamations & messages', badge: (stats?.open_claims ?? 0) + (stats?.unread_messages ?? 0) },
    { to: '/dashboard/clients', icon: Users, label: 'Clients' },
    { to: '/dashboard/contenu', icon: FileText, label: 'Contenu & réglages' },
  ]

  const logout = async () => {
    await api.logout().catch(() => undefined)
    clear()
    navigate('/')
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link to="/dashboard" className="font-display text-xl">
          Back-office<span className="text-accent">.</span>
        </Link>
        <button className="rounded-full p-2 hover:bg-sand lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-ink text-bg' : 'text-ink-soft hover:bg-sand hover:text-ink')}
          >
            <n.icon className="size-4 shrink-0" />
            <span className="flex-1 truncate">{n.label}</span>
            {!!n.badge && <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', n.badgeTone === 'warn' ? 'bg-warning/20 text-warning' : 'bg-accent text-accent-ink')}>{n.badge}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line p-3">
        <Link to="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-sand">
          <ExternalLink className="size-4" /> Voir la boutique
        </Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-danger hover:bg-danger/10">
          <LogOut className="size-4" /> Déconnexion
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-bg" dir="ltr" lang="fr">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 border-e border-line bg-surface lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 bg-surface shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:ps-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur md:px-8">
          <button className="rounded-full p-2 hover:bg-sand lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">
            <Menu className="size-5" />
          </button>
          <div className="ms-auto flex items-center gap-2">
            <ThemeToggle />
            <span className="grid size-9 place-items-center rounded-full bg-ink text-sm font-bold text-bg" title={user?.email}>
              {(user?.first_name || user?.email || '?')[0].toUpperCase()}
            </span>
          </div>
        </header>
        <main className="p-4 md:p-8">
          <Routes>
            <Route index element={<OverviewPage />} />
            <Route path="commandes" element={<OrdersPage />} />
            <Route path="produits" element={<ProductsPage />} />
            <Route path="produits/nouveau" element={<ProductEditorPage />} />
            <Route path="produits/:id" element={<ProductEditorPage />} />
            <Route path="catalogue" element={<CatalogSettingsPage />} />
            <Route path="livraison" element={<ShippingPage />} />
            <Route path="promotions" element={<CouponsPage />} />
            <Route path="avis" element={<ReviewsPage />} />
            <Route path="messages" element={<InboxPage />} />
            <Route path="clients" element={<CustomersPage />} />
            <Route path="contenu" element={<ContentPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
