import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Heart, Search, ShoppingBag, Trash2, Truck, User, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'

import { api } from '@/api/endpoints'
import { ButtonLink } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { EmptyState, QuantityStepper } from '@/components/ui/misc'
import { useCategories, useSite } from '@/features/content/api'
import { useDebounced, useLockBody } from '@/lib/hooks'
import { formatPrice } from '@/lib/format'
import { useAuth } from '@/stores/auth'
import { cartSubtotal, useCart } from '@/stores/cart'
import { useUi } from '@/stores/ui'

import { LangSwitch, NAV } from './Header'

/** Close any open panel when the route changes. */
export function useClosePanelsOnNavigate() {
  const { pathname, search } = useLocation()
  const close = useUi((s) => s.close)
  useEffect(() => close(), [pathname, search, close])
}

export function MobileMenu() {
  const { t } = useTranslation()
  const panel = useUi((s) => s.panel)
  const close = useUi((s) => s.close)
  const { data: categories } = useCategories()
  const user = useAuth((s) => s.user)
  return (
    <Drawer open={panel === 'menu'} onClose={close} side="start" title={t('common.menu')}>
      <nav className="flex flex-col px-3 py-2">
        {NAV.map((item) => (
          <Link key={item.to} to={item.to} className="rounded-xl px-3 py-3 text-lg font-medium hover:bg-sand">
            {t(item.key)}
          </Link>
        ))}
      </nav>
      <div className="px-6 pt-4">
        <p className="eyebrow mb-3">{t('common.categories')}</p>
        <div className="grid grid-cols-3 gap-3">
          {categories?.map((c) => (
            <Link key={c.id} to={`/boutique?category=${c.slug}`} className="group text-center">
              <div className="aspect-square overflow-hidden rounded-2xl bg-sand">
                {c.image && <img src={c.image} alt="" loading="lazy" className="size-full object-cover transition group-hover:scale-105" />}
              </div>
              <span className="mt-1.5 block truncate text-xs font-medium">{c.name}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="mt-6 flex items-center gap-2 border-t border-line px-6 py-4">
        <Link to={user ? '/compte' : '/connexion'} className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-sand">
          <User className="size-4" /> {user ? t('common.account') : t('common.login')}
        </Link>
        <Link to="/favoris" className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-sand">
          <Heart className="size-4" /> {t('common.wishlist')}
        </Link>
        <LangSwitch className="ms-auto" />
      </div>
    </Drawer>
  )
}

export function SearchOverlay() {
  const { t } = useTranslation()
  const panel = useUi((s) => s.panel)
  const close = useUi((s) => s.close)
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const debounced = useDebounced(q.trim(), 200)
  const inputRef = useRef<HTMLInputElement>(null)
  const open = panel === 'search'
  useLockBody(open)

  const { data, isFetching } = useQuery({
    queryKey: ['suggest', debounced],
    queryFn: () => api.suggest(debounced),
    enabled: open && debounced.length >= 2,
    staleTime: 60_000,
  })

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
    else setQ('')
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open) return null
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (q.trim()) navigate(`/boutique?search=${encodeURIComponent(q.trim())}`)
  }

  return (
    <div className="fixed inset-0 z-50 bg-bg/97 backdrop-blur-md animate-fade-up" role="dialog" aria-modal="true" aria-label={t('common.search')}>
      <div className="container-page max-w-3xl pt-6 md:pt-16">
        <form onSubmit={submit} className="flex items-center gap-3 border-b-2 border-ink pb-3">
          <Search className="size-6 shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('common.searchPlaceholder')}
            className="w-full bg-transparent font-display text-2xl outline-none placeholder:text-muted/60 md:text-4xl"
            aria-label={t('common.search')}
          />
          <button type="button" onClick={close} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.close')}>
            <X className="size-6" />
          </button>
        </form>

        <div className="mt-8" aria-live="polite">
          {debounced.length >= 2 && data && (
            <>
              {data.categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {data.categories.map((c) => (
                    <Link key={c.id} to={`/boutique?category=${c.slug}`} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-ink">
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              {data.products.length === 0 && !isFetching ? (
                <p className="text-muted">{t('common.noResults')}</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {data.products.map((p) => (
                    <li key={p.slug}>
                      <Link to={`/produit/${p.slug}`} className="flex items-center gap-4 rounded-2xl p-2 hover:bg-sand">
                        <img src={p.image ?? ''} alt="" className="size-16 rounded-xl bg-sand object-cover" />
                        <span className="flex-1">
                          <span className="block font-medium">{p.name}</span>
                          <span className="text-sm text-muted">{formatPrice(p.price)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {data.products.length > 0 && (
                <button onClick={submit} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">
                  {t('shop.searchFor', { q: debounced })} <ArrowRight className="size-4 rtl:rotate-180" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const { t } = useTranslation()
  const { data } = useSite()
  const threshold = data?.settings.free_shipping_threshold
  if (!threshold) return null
  const pct = Math.min(100, (subtotal / threshold) * 100)
  const left = threshold - subtotal
  return (
    <div className="rounded-2xl bg-sand p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        <Truck className="size-4 text-accent" />
        {left > 0 ? t('cart.freeProgress', { amount: formatPrice(left) }) : t('cart.freeReached')}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function CartDrawer() {
  const { t } = useTranslation()
  const panel = useUi((s) => s.panel)
  const close = useUi((s) => s.close)
  const { lines, setQuantity, remove } = useCart()
  const subtotal = cartSubtotal(lines)

  return (
    <Drawer
      open={panel === 'cart'}
      onClose={close}
      title={t('cart.title')}
      footer={
        lines.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-lg">
              <span>{t('cart.subtotal')}</span>
              <span className="font-bold tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-xs text-muted">{t('cart.shippingNote')}</p>
            <ButtonLink to="/commande" variant="accent" size="lg" className="w-full">
              {t('cart.checkout')}
            </ButtonLink>
            <ButtonLink to="/panier" variant="outline" className="w-full">
              {t('product.viewCart')}
            </ButtonLink>
          </div>
        )
      }
    >
      {lines.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="size-7" />} title={t('cart.empty')}>
          <ButtonLink to="/boutique" variant="primary">
            {t('cart.emptyCta')}
          </ButtonLink>
        </EmptyState>
      ) : (
        <div className="space-y-5 p-5">
          <FreeShippingMeter subtotal={subtotal} />
          <ul className="divide-y divide-line">
            {lines.map((l) => (
              <li key={l.variantId} className="flex gap-4 py-4">
                <Link to={`/produit/${l.slug}`} className="shrink-0">
                  <img src={l.image ?? ''} alt="" className="size-24 rounded-xl bg-sand object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/produit/${l.slug}`} className="line-clamp-2 font-medium hover:underline">
                      {l.name}
                    </Link>
                    <button onClick={() => remove(l.variantId)} className="-m-1 p-1 text-muted hover:text-danger" aria-label={t('common.remove')}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted">{[l.colorName, l.sizeLabel && `${t('shop.size')} ${l.sizeLabel}`].filter(Boolean).join(' · ')}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <QuantityStepper size="sm" value={l.quantity} max={Math.min(l.maxStock, 10)} onChange={(q) => setQuantity(l.variantId, q)} label={t('product.quantity')} />
                    <span className="font-semibold tabular-nums">{formatPrice(l.unitPrice * l.quantity)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  )
}
