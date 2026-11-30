import { Banknote, MessageCircle, RefreshCw, Truck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/cn'

export function TrustBar({ compact, className }: { compact?: boolean; className?: string }) {
  const { t } = useTranslation()
  const items = [
    { icon: Truck, title: t('trust.delivery'), desc: t('trust.deliveryDesc') },
    { icon: Banknote, title: t('trust.cod'), desc: t('trust.codDesc') },
    { icon: RefreshCw, title: t('trust.exchange'), desc: t('trust.exchangeDesc') },
    { icon: MessageCircle, title: t('trust.support'), desc: t('trust.supportDesc') },
  ]
  return (
    <div className={cn('grid grid-cols-2 gap-3', !compact && 'lg:grid-cols-4', className)}>
      {items.map(({ icon: Icon, title, desc }) => (
        <div key={title} className={cn('flex items-center gap-3 rounded-2xl', compact ? 'bg-sand/70 p-3' : 'bg-surface p-4 md:p-5 border border-line')}>
          <span className={cn('grid shrink-0 place-items-center rounded-full bg-accent/10 text-accent', compact ? 'size-9' : 'size-11')}>
            <Icon className={compact ? 'size-4' : 'size-5'} />
          </span>
          <span className="min-w-0">
            <span className={cn('block font-semibold leading-tight', compact ? 'text-xs' : 'text-sm')}>{title}</span>
            <span className="block text-xs text-muted">{desc}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
