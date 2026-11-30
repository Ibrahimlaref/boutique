import { ImagePlus, Search } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import type { OrderStatus } from '@/api/types'
import { Badge } from '@/components/ui/misc'
import { cn } from '@/lib/cn'
import { useDebounced } from '@/lib/hooks'

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Nouvelle',
  confirmed: 'Confirmée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  returned: 'Retournée',
  cancelled: 'Annulée',
}
export const STATUS_ORDER: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled']

const STATUS_TONE: Record<OrderStatus, 'neutral' | 'accent' | 'success' | 'danger' | 'warning' | 'dark'> = {
  new: 'accent',
  confirmed: 'warning',
  shipped: 'dark',
  delivered: 'success',
  returned: 'danger',
  cancelled: 'neutral',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('card min-w-0 p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({ label, value, hint, icon, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'default' | 'alert' }) {
  return (
    <div className="card flex items-start justify-between gap-3 p-5">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="mt-2 text-3xl font-bold tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
      {icon && <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tone === 'alert' ? 'bg-warning/12 text-warning' : 'bg-sand text-ink-soft')}>{icon}</span>}
    </div>
  )
}

export function SearchBox({ onChange, placeholder = 'Rechercher…' }: { onChange: (v: string) => void; placeholder?: string }) {
  const [v, setV] = useState('')
  const debounced = useDebounced(v, 300)
  useEffect(() => {
    onChange(debounced)
  }, [debounced]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input className="input h-10 w-64 max-w-full ps-9 text-sm" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} aria-label={placeholder} />
    </div>
  )
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line text-start text-xs text-muted">
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 text-start font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="p-10 text-center text-sm text-muted">Aucun élément.</p>}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-success' : 'bg-line')}
    >
      <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'start-[1.375rem]' : 'start-0.5')} />
    </button>
  )
}

export function ImageInput({ value, onChange, label = 'Image', aspect = 'aspect-square' }: { value?: string | null; onChange: (f: File) => void; label?: string; aspect?: string }) {
  const [preview, setPreview] = useState<string | null>(null)
  const src = preview ?? value
  return (
    <label className="block cursor-pointer">
      <span className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</span>
      <span className={cn('relative grid w-full place-items-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-sand/50 transition hover:border-ink', aspect)}>
        {src ? <img src={src} alt="" className="absolute inset-0 size-full object-cover" /> : <ImagePlus className="size-6 text-muted" />}
      </span>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) {
            setPreview(URL.createObjectURL(f))
            onChange(f)
          }
        }}
      />
    </label>
  )
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode }[] }) {
  return (
    <div className="scrollbar-none mb-5 flex gap-1 overflow-x-auto rounded-xl bg-sand p-1">
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={cn('shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition', value === it.value ? 'bg-surface shadow-soft' : 'text-ink-soft hover:text-ink')}
        >
          {it.label}
        </button>
      ))}
    </div>
  )
}
