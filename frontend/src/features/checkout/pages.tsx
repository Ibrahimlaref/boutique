import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { CheckCircle2, Package, Search, ShoppingBag, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'

import { apiErrorMessage } from '@/api/client'
import { api } from '@/api/endpoints'
import type { Order } from '@/api/types'
import { FreeShippingMeter } from '@/components/layout/Panels'
import { TrustBar } from '@/components/layout/TrustBar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { TextInput } from '@/components/ui/Field'
import { Breadcrumbs, EmptyState, QuantityStepper } from '@/components/ui/misc'
import { formatDate, formatPhone, formatPrice } from '@/lib/format'
import { usePageMeta } from '@/lib/hooks'
import { cartSubtotal, toApiItems, useCart, type CartLine } from '@/stores/cart'

import { LAST_ORDER_KEY, OrderForm } from './OrderForm'

/** Keep cart stock limits fresh (server is the source of truth). */
function useSyncCartStock(lines: CartLine[]) {
  const syncStock = useCart((s) => s.syncStock)
  const ids = lines.map((l) => `${l.variantId}:${l.quantity}`).join(',')
  useEffect(() => {
    if (!lines.length) return
    api
      .quote({ items: toApiItems(lines) })
      .then((q) => syncStock(Object.fromEntries(q.lines.map((l) => [l.variant, l.stock]))))
      .catch(() => {
        /* the checkout form shows stock errors */
      })
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function CartPage() {
  const { t } = useTranslation()
  const { lines, setQuantity, remove } = useCart()
  usePageMeta(t('cart.title'))
  useSyncCartStock(lines)
  const subtotal = cartSubtotal(lines)

  if (!lines.length) {
    return (
      <div className="container-page">
        <EmptyState icon={<ShoppingBag className="size-7" />} title={t('cart.empty')}>
          <ButtonLink to="/boutique">{t('cart.emptyCta')}</ButtonLink>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="container-page animate-fade-up pt-8">
      <h1 className="mb-8 font-display text-4xl">{t('cart.title')}</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((l) => (
            <li key={l.variantId} className="flex gap-5 py-6">
              <Link to={`/produit/${l.slug}`}>
                <img src={l.image ?? ''} alt="" className="size-28 rounded-2xl bg-sand object-cover md:size-32" />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link to={`/produit/${l.slug}`} className="font-medium hover:underline">
                      {l.name}
                    </Link>
                    <p className="mt-1 text-sm text-muted">{[l.colorName, l.sizeLabel && `${t('shop.size')} ${l.sizeLabel}`].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 text-sm text-muted tabular-nums">{formatPrice(l.unitPrice)}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatPrice(l.unitPrice * l.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <QuantityStepper size="sm" value={l.quantity} max={Math.min(10, l.maxStock)} onChange={(q) => setQuantity(l.variantId, q)} label={t('product.quantity')} />
                  <button onClick={() => remove(l.variantId)} className="flex items-center gap-1.5 text-sm text-muted hover:text-danger">
                    <Trash2 className="size-4" /> {t('common.remove')}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <FreeShippingMeter subtotal={subtotal} />
          <div className="card space-y-4 p-6">
            <div className="flex items-center justify-between text-lg">
              <span>{t('cart.subtotal')}</span>
              <span className="font-bold tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-xs text-muted">{t('cart.shippingNote')}</p>
            <ButtonLink to="/commande" variant="accent" size="lg" className="w-full">
              {t('cart.checkout')}
            </ButtonLink>
            <ButtonLink to="/boutique" variant="ghost" className="w-full">
              {t('cart.continue')}
            </ButtonLink>
          </div>
        </aside>
      </div>
      <TrustBar className="mt-16" />
    </div>
  )
}

export function CheckoutPage() {
  const { t } = useTranslation()
  const { lines, clear } = useCart()
  usePageMeta(t('checkout.title'))
  useSyncCartStock(lines)
  const [placed, setPlaced] = useState(false)

  if (!lines.length && !placed) {
    return (
      <div className="container-page">
        <EmptyState icon={<ShoppingBag className="size-7" />} title={t('cart.empty')}>
          <ButtonLink to="/boutique">{t('cart.emptyCta')}</ButtonLink>
        </EmptyState>
      </div>
    )
  }

  const summaryTop = (
    <ul className="max-h-72 space-y-3 overflow-y-auto">
      {lines.map((l) => (
        <li key={l.variantId} className="flex items-center gap-3">
          <span className="relative">
            <img src={l.image ?? ''} alt="" className="size-16 rounded-xl bg-sand object-cover" />
            <span className="absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-bg">{l.quantity}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{l.name}</span>
            <span className="text-xs text-muted">{[l.colorName, l.sizeLabel].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="text-sm font-semibold tabular-nums">{formatPrice(l.unitPrice * l.quantity)}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="container-page animate-fade-up pt-8">
      <Breadcrumbs items={[{ label: t('common.cart'), to: '/panier' }, { label: t('checkout.title') }]} />
      <h1 className="mt-4 mb-8 font-display text-4xl">{t('checkout.title')}</h1>
      <OrderForm
        mode="checkout"
        items={lines}
        summaryTop={summaryTop}
        onPlaced={() => {
          setPlaced(true)
          clear()
        }}
      />
    </div>
  )
}

export function OrderDetails({ order }: { order: Order }) {
  const { t } = useTranslation()
  return (
    <div className="card divide-y divide-line">
      <ul className="space-y-3 p-5">
        {order.items.map((it) => (
          <li key={it.id} className="flex items-center gap-3">
            <img src={it.image ?? ''} alt="" className="size-14 rounded-xl bg-sand object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{it.product_name}</span>
              <span className="text-xs text-muted">{[it.color_name, it.size_label, `×${it.quantity}`].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="text-sm font-semibold tabular-nums">{formatPrice(it.line_total)}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-2 p-5 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">{t('checkout.subtotal')}</span>
          <span className="tabular-nums">{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">
            {t('checkout.shipping')} ({order.delivery_type === 'desk' ? t('product.deskDelivery') : t('product.homeDelivery')})
          </span>
          <span className="tabular-nums">{order.shipping_cost ? formatPrice(order.shipping_cost) : t('product.free')}</span>
        </div>
        {!!order.discount && (
          <div className="flex justify-between text-success">
            <span>
              {t('checkout.discount')} {order.coupon_code && `(${order.coupon_code})`}
            </span>
            <span className="tabular-nums">−{formatPrice(order.discount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 text-base font-bold">
          <span>{t('checkout.total')}</span>
          <span className="tabular-nums">{formatPrice(order.total)}</span>
        </div>
      </div>
      <div className="space-y-1 p-5 text-sm text-ink-soft">
        <p className="font-semibold text-ink">{order.full_name}</p>
        <p dir="ltr" className="rtl:text-end">{formatPhone(order.phone)}</p>
        <p>
          {[order.address, order.commune, `${String(order.wilaya_code).padStart(2, '0')} - ${order.wilaya_name}`].filter(Boolean).join(', ')}
        </p>
      </div>
    </div>
  )
}

export function OrderSuccessPage() {
  const { t } = useTranslation()
  const { number } = useParams()
  const location = useLocation()
  usePageMeta(t('success.title'))
  const stateOrder = (location.state as { order?: Order } | null)?.order
  const stored = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? 'null') as { number: string; phone: string } | null
    } catch {
      return null
    }
  })()
  const { data: fetched } = useQuery({
    queryKey: ['order', number],
    queryFn: () => api.lookupOrder(number!, stored!.phone),
    enabled: !stateOrder && !!stored && stored.number === number,
  })
  const order = stateOrder ?? fetched

  return (
    <div className="container-page max-w-2xl animate-fade-up pt-12 text-center">
      <div className="mx-auto grid size-20 place-items-center rounded-full bg-success/12 text-success">
        <CheckCircle2 className="size-10" />
      </div>
      <h1 className="mt-6 font-display text-4xl">{t('success.title')}</h1>
      {order && <p className="mt-3 text-ink-soft">{t('success.subtitle', { phone: formatPhone(order.phone) })}</p>}
      <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-sand px-5 py-2 text-sm">
        {t('success.number')} <strong className="tabular-nums">{number}</strong>
      </p>
      {order && (
        <div className="mt-10 text-start">
          <h2 className="mb-4 font-display text-2xl">{t('success.details')}</h2>
          <OrderDetails order={order} />
        </div>
      )}
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/boutique">{t('success.continue')}</ButtonLink>
        <ButtonLink to={`/suivi?number=${number}`} variant="outline">
          {t('success.track')}
        </ButtonLink>
      </div>
    </div>
  )
}

const STATUS_STEPS = ['new', 'confirmed', 'shipped', 'delivered'] as const

export function OrderTimeline({ status }: { status: Order['status'] }) {
  const { t } = useTranslation()
  if (status === 'cancelled' || status === 'returned') {
    return <p className="rounded-xl bg-danger/10 p-3 text-center text-sm font-semibold text-danger">{t(`status.${status}`)}</p>
  }
  const idx = STATUS_STEPS.indexOf(status as (typeof STATUS_STEPS)[number])
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STATUS_STEPS.map((s, i) => (
        <li key={s} className="text-center">
          <div className={`mx-auto h-1.5 rounded-full ${i <= idx ? 'bg-accent' : 'bg-line'}`} />
          <p className={`mt-2 text-xs font-semibold ${i <= idx ? 'text-ink' : 'text-muted'}`}>{t(`status.${s}`)}</p>
        </li>
      ))}
    </ol>
  )
}

export function TrackOrderPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const [number, setNumber] = useState(params.get('number') ?? '')
  const [phone, setPhone] = useState('')
  usePageMeta(t('track.title'))
  const lookup = useMutation({ mutationFn: () => api.lookupOrder(number.trim(), phone) })

  return (
    <div className="container-page max-w-2xl animate-fade-up pt-12">
      <div className="mb-8 text-center">
        <Package className="mx-auto size-10 text-accent" />
        <h1 className="mt-4 font-display text-4xl">{t('track.title')}</h1>
        <p className="mt-2 text-ink-soft">{t('track.subtitle')}</p>
      </div>
      <form
        className="card grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          lookup.mutate()
        }}
      >
        <TextInput label={t('success.number')} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="MP-000123" required />
        <TextInput label={t('checkout.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" dir="ltr" required />
        <Button type="submit" loading={lookup.isPending} icon={<Search className="size-4" />}>
          {t('track.find')}
        </Button>
      </form>
      {lookup.isError && (
        <p className="mt-4 text-center text-sm text-danger">
          {isAxiosError(lookup.error) && lookup.error.response?.status === 404 ? t('track.notFound') : apiErrorMessage(lookup.error)}
        </p>
      )}
      {lookup.data && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <p className="font-semibold">
              {lookup.data.number} · <span className="text-muted">{formatDate(lookup.data.created_at)}</span>
            </p>
          </div>
          <OrderTimeline status={lookup.data.status} />
          <OrderDetails order={lookup.data} />
        </div>
      )}
    </div>
  )
}
