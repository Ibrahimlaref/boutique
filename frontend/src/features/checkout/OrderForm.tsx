import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Banknote, Building2, Home, ShieldCheck, Tag } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'

import { apiErrorMessage, apiFieldErrors } from '@/api/client'
import { api } from '@/api/endpoints'
import type { DeliveryType } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field'
import { useCommunes, useWilayas } from '@/features/content/api'
import { cn } from '@/lib/cn'
import { formatPrice } from '@/lib/format'
import { useDebounced } from '@/lib/hooks'
import { phoneField, requiredText } from '@/lib/validation'
import { useAuth } from '@/stores/auth'
import { toApiItems } from '@/stores/cart'
import { usePrefs } from '@/stores/ui'

const CUSTOMER_KEY = 'mp-customer'
export const LAST_ORDER_KEY = 'mp-last-order'

function loadCustomer(): Partial<FormValues> {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? '{}')
  } catch {
    return {}
  }
}

const makeSchema = (t: TFunction) =>
  z
    .object({
      full_name: requiredText(t, 3),
      phone: phoneField(t),
      wilaya: z.string().min(1, { message: t('errors.required') }),
      commune: requiredText(t),
      address: z.string().trim(),
      delivery_type: z.enum(['home', 'desk']),
      customer_note: z.string().max(500),
      coupon_code: z.string().trim().max(30),
      website: z.string().max(0),
    })
    .refine((v) => v.delivery_type === 'desk' || v.address.length > 0, { path: ['address'], message: t('errors.required') })

type FormValues = z.infer<ReturnType<typeof makeSchema>>

interface OrderFormProps {
  items: { variantId: number; quantity: number }[]
  mode: 'express' | 'checkout'
  /** extra content at the top of the summary column (checkout: cart lines) */
  summaryTop?: ReactNode
  onPlaced?: () => void
  /** called before submit; return false to block (e.g. size not chosen) */
  beforeSubmit?: () => boolean
}

export function OrderForm({ items, mode, summaryTop, onPlaced, beforeSubmit }: OrderFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const savedWilaya = usePrefs((s) => s.wilayaId)
  const setWilaya = usePrefs((s) => s.setWilaya)
  const { data: wilayas } = useWilayas()
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const schema = useMemo(() => makeSchema(t), [t])

  const saved = useMemo(loadCustomer, [])
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: saved.full_name ?? ([user?.first_name, user?.last_name].filter(Boolean).join(' ') || ''),
      phone: saved.phone ?? user?.phone ?? '',
      wilaya: saved.wilaya ?? (savedWilaya ? String(savedWilaya) : ''),
      commune: saved.commune ?? '',
      address: saved.address ?? '',
      delivery_type: 'home',
      customer_note: '',
      coupon_code: '',
      website: '',
    },
  })
  const { register, handleSubmit, setValue, setError, control, formState } = form
  const wilayaValue = useWatch({ control, name: 'wilaya' })
  const delivery = useWatch({ control, name: 'delivery_type' }) as DeliveryType
  const couponInput = useWatch({ control, name: 'coupon_code' })
  const wilayaId = wilayaValue ? Number(wilayaValue) : null
  const wilaya = wilayas?.find((w) => w.id === wilayaId)
  const { data: communes } = useCommunes(wilayaId)

  // wilaya picked in the shipping estimator pre-fills the form
  useEffect(() => {
    if (savedWilaya && !form.getValues('wilaya')) setValue('wilaya', String(savedWilaya))
  }, [savedWilaya, form, setValue])

  // stop-desk not offered in this wilaya -> fall back to home
  useEffect(() => {
    if (wilaya && wilaya.desk_price == null && delivery === 'desk') setValue('delivery_type', 'home')
    if (wilayaId) setWilaya(wilayaId)
  }, [wilaya, wilayaId, delivery, setValue, setWilaya])

  const apiItems = useMemo(() => toApiItems(items), [items])
  // debounce a string (stable identity) rather than an object
  const quoteJson = useDebounced(JSON.stringify({ apiItems, wilayaId, delivery, appliedCoupon }), 150)
  const quoteKey = useMemo(
    () => JSON.parse(quoteJson) as { apiItems: typeof apiItems; wilayaId: number | null; delivery: DeliveryType; appliedCoupon: string },
    [quoteJson],
  )
  const quote = useQuery({
    queryKey: ['quote', quoteKey],
    queryFn: () =>
      api.quote({ items: quoteKey.apiItems, wilaya: quoteKey.wilayaId, delivery_type: quoteKey.delivery, coupon_code: quoteKey.appliedCoupon || undefined }),
    enabled: quoteKey.apiItems.length > 0,
    retry: false,
  })

  const place = useMutation({
    mutationFn: (v: FormValues) =>
      api.createOrder({
        items: apiItems,
        full_name: v.full_name,
        phone: v.phone,
        wilaya: Number(v.wilaya),
        commune: v.commune,
        address: v.address,
        delivery_type: v.delivery_type,
        customer_note: v.customer_note,
        coupon_code: appliedCoupon || undefined,
        email: user?.email ?? '',
        website: v.website,
      }),
    onSuccess: (order, v) => {
      try {
        const { full_name, phone, wilaya, commune, address } = v
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ full_name, phone, wilaya, commune, address }))
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ number: order.number, phone: order.phone }))
      } catch {
        /* storage unavailable */
      }
      onPlaced?.()
      navigate(`/commande/merci/${order.number}`, { state: { order } })
    },
    onError: (err) => {
      const fields = apiFieldErrors(err)
      let mapped = false
      for (const [k, msg] of Object.entries(fields)) {
        if (k in form.getValues()) {
          setError(k as keyof FormValues, { message: msg })
          mapped = true
        }
      }
      if (!mapped || fields.items) toast.error(apiErrorMessage(err, t('errors.generic')))
    },
  })

  const onSubmit = handleSubmit((v) => {
    if (beforeSubmit && !beforeSubmit()) return
    place.mutate(v)
  })

  const q = quote.data
  const quoteError = quote.error ? apiErrorMessage(quote.error) : null
  const e = formState.errors

  const deliveryOption = (type: DeliveryType, icon: ReactNode, title: string, desc: string, price: number | null | undefined) => {
    const disabled = type === 'desk' && wilaya != null && wilaya.desk_price == null
    return (
      <label
        className={cn(
          'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 transition',
          delivery === type ? 'border-ink bg-surface' : 'border-line hover:border-muted',
          disabled && 'pointer-events-none opacity-40',
        )}
      >
        <input type="radio" value={type} {...register('delivery_type')} className="sr-only" disabled={disabled} />
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', delivery === type ? 'bg-ink text-bg' : 'bg-sand text-muted')}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{title}</span>
          <span className="block text-xs text-muted">{desc}</span>
        </span>
        <span className="text-sm font-bold tabular-nums">
          {!wilaya ? '—' : disabled ? t('product.unavailable') : price === 0 ? t('product.free') : formatPrice(price)}
        </span>
      </label>
    )
  }

  const homePrice = wilaya ? (q && delivery === 'home' && q.free_shipping_applied ? 0 : wilaya.home_price) : undefined

  const fields = (
    <div className="@container space-y-4">
      <div className="grid gap-4 @md:grid-cols-2">
        <TextInput label={t('checkout.fullName')} autoComplete="name" error={e.full_name?.message} {...register('full_name')} />
        <TextInput label={t('checkout.phone')} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05 XX XX XX XX" hint={t('checkout.phoneHint')} error={e.phone?.message} className="rtl:text-end" {...register('phone')} />
      </div>
      <div className="grid gap-4 @md:grid-cols-2">
        <SelectInput label={t('checkout.wilaya')} error={e.wilaya?.message} {...register('wilaya')}>
          <option value="">{t('checkout.chooseWilaya')}</option>
          {wilayas?.map((w) => (
            <option key={w.id} value={w.id}>
              {String(w.code).padStart(2, '0')} - {w.name}
            </option>
          ))}
        </SelectInput>
        <TextInput label={t('checkout.commune')} list="communes" placeholder={t('checkout.communePlaceholder')} autoComplete="address-level2" error={e.commune?.message} {...register('commune')} />
        <datalist id="communes">
          {communes?.map((c) => <option key={c.id} value={c.name} />)}
        </datalist>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-soft">{t('checkout.deliveryType')}</legend>
        <div className="grid gap-2 @lg:grid-cols-2">
          {deliveryOption('home', <Home className="size-4" />, t('checkout.homeDelivery'), t('checkout.homeDesc'), homePrice)}
          {deliveryOption('desk', <Building2 className="size-4" />, t('checkout.deskDelivery'), t('checkout.deskDesc'), wilaya?.desk_price)}
        </div>
      </fieldset>
      {delivery === 'home' && <TextInput label={t('checkout.address')} placeholder={t('checkout.addressPlaceholder')} autoComplete="street-address" error={e.address?.message} {...register('address')} />}
      {mode === 'checkout' && <TextArea label={t('checkout.note')} optional={t('common.optional')} placeholder={t('checkout.notePlaceholder')} rows={2} {...register('customer_note')} />}
      {/* honeypot: hidden from humans */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -start-[9999px] h-0 w-0 opacity-0" {...register('website')} />
    </div>
  )

  const totals = (
    <div className="space-y-2.5 text-sm">
      <Row label={t('checkout.subtotal')} value={q ? formatPrice(q.subtotal) : '—'} />
      <Row label={t('checkout.shipping')} value={!wilaya ? t('checkout.toBeCalculated') : q ? (q.shipping_cost === 0 ? t('product.free') : formatPrice(q.shipping_cost)) : '—'} />
      {!!q?.discount && <Row label={`${t('checkout.discount')} (${q.coupon_code})`} value={`−${formatPrice(q.discount)}`} accent />}
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <span className="font-semibold">{t('checkout.total')}</span>
        <span className="text-2xl font-bold tabular-nums">{q ? formatPrice(q.total) : '—'}</span>
      </div>
    </div>
  )

  const couponBox = (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input className="input h-11 ps-9 uppercase" placeholder={t('checkout.coupon')} aria-label={t('checkout.coupon')} {...register('coupon_code')} />
        </div>
        <Button variant="outline" onClick={() => setAppliedCoupon(couponInput.trim().toUpperCase())} disabled={!couponInput.trim()}>
          {t('common.apply')}
        </Button>
      </div>
      {q?.coupon_error && appliedCoupon && <p className="mt-1.5 text-xs font-medium text-danger">{q.coupon_error}</p>}
      {q?.coupon_code && <p className="mt-1.5 text-xs font-medium text-success">{t('checkout.couponApplied', { code: q.coupon_code })}</p>}
    </div>
  )

  const submit = (
    <>
      {quoteError && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{quoteError}</p>}
      <Button type="submit" variant="accent" size="lg" className="w-full" loading={place.isPending} disabled={!!quoteError && items.length > 0}>
        {place.isPending ? t('checkout.placing') : mode === 'express' ? t('product.orderNow') : t('checkout.placeOrder')}
      </Button>
      <p className="flex items-start gap-2 text-xs text-muted">
        <Banknote className="mt-0.5 size-4 shrink-0" /> {t('checkout.cod')}
      </p>
    </>
  )

  if (mode === 'express') {
    return (
      <form onSubmit={onSubmit} noValidate className="relative space-y-5">
        {fields}
        <div className="rounded-2xl bg-sand/60 p-4">{totals}</div>
        {submit}
      </form>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-10 lg:grid-cols-[1fr_420px]">
      <div className="space-y-8">
        <section>
          <h2 className="mb-5 flex items-center gap-3 font-display text-2xl">
            <span className="grid size-8 place-items-center rounded-full bg-ink text-sm text-bg">1</span> {t('checkout.contact')} & {t('checkout.delivery')}
          </h2>
          {fields}
        </section>
      </div>
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card space-y-5 p-6">
          <h2 className="font-display text-2xl">{t('checkout.summary')}</h2>
          {summaryTop}
          {couponBox}
          {totals}
          {submit}
          <p className="flex items-center justify-center gap-2 text-xs text-muted">
            <ShieldCheck className="size-4" /> {t('product.secure')}
          </p>
        </div>
      </aside>
    </form>
  )
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-soft">{label}</span>
      <span className={cn('font-semibold tabular-nums', accent && 'text-success')}>{value}</span>
    </div>
  )
}
