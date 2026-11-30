import { Building2, Home, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useSite, useWilayas } from '@/features/content/api'
import { formatPrice } from '@/lib/format'
import { usePrefs } from '@/stores/ui'

/** Shows home / stop-desk price and delay for the chosen wilaya — right on the product page. */
export function ShippingEstimator({ subtotal }: { subtotal: number }) {
  const { t } = useTranslation()
  const { data: wilayas } = useWilayas()
  const { data: site } = useSite()
  const wilayaId = usePrefs((s) => s.wilayaId)
  const setWilaya = usePrefs((s) => s.setWilaya)
  const w = wilayas?.find((x) => x.id === wilayaId)
  const threshold = site?.settings.free_shipping_threshold
  const freeHome = !!threshold && subtotal >= threshold

  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Truck className="size-4 text-accent" /> {t('product.shippingTitle')}
        </span>
        <select
          className="input h-9 flex-1 py-0 text-sm"
          value={wilayaId ?? ''}
          onChange={(e) => setWilaya(e.target.value ? Number(e.target.value) : null)}
          aria-label={t('checkout.wilaya')}
        >
          <option value="">{t('product.chooseWilaya')}</option>
          {wilayas?.map((x) => (
            <option key={x.id} value={x.id}>
              {String(x.code).padStart(2, '0')} - {x.name}
            </option>
          ))}
        </select>
      </div>
      {w && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2 rounded-xl bg-sand/70 p-3">
            <Home className="size-4 text-muted" />
            <div>
              <p className="text-xs text-muted">{t('product.homeDelivery')}</p>
              <p className="font-semibold">{freeHome ? t('product.free') : formatPrice(w.home_price)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-sand/70 p-3">
            <Building2 className="size-4 text-muted" />
            <div>
              <p className="text-xs text-muted">{t('product.deskDelivery')}</p>
              <p className="font-semibold">{w.desk_price == null ? t('product.unavailable') : formatPrice(w.desk_price)}</p>
            </div>
          </div>
          <p className="col-span-2 text-xs text-muted">⏱ {/^\d+(-\d+)?$/.test(w.delivery_days) ? t('product.days', { days: w.delivery_days }) : w.delivery_days}</p>
        </div>
      )}
      {threshold && !w && <p className="mt-2 text-xs text-muted">{t('product.freeOver', { amount: formatPrice(threshold) })}</p>}
    </div>
  )
}
