import { ChevronDown, ChevronRight, Minus, Plus, Star } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'

import { cn } from '@/lib/cn'
import { formatPrice } from '@/lib/format'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-sand', className)}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5" />
    </div>
  )
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'success' | 'danger' | 'dark' | 'warning'; className?: string }) {
  const tones = {
    neutral: 'bg-sand text-ink-soft',
    accent: 'bg-accent text-accent-ink',
    success: 'bg-success/12 text-success',
    danger: 'bg-danger/10 text-danger',
    warning: 'bg-warning/12 text-warning',
    dark: 'bg-ink text-bg',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide', tones[tone], className)}>{children}</span>
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-gold', className)} aria-label={`${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-current' : 'fill-transparent opacity-40'} strokeWidth={1.5} />
      ))}
    </span>
  )
}

export function Price({ value, compareAt, className, size = 'md' }: { value: number; compareAt?: number | null; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl md:text-3xl' }
  const onSale = !!compareAt && compareAt > value
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn('font-bold tabular-nums', sizes[size], onSale && 'text-accent')}>{formatPrice(value)}</span>
      {onSale && <s className="text-sm text-muted tabular-nums">{formatPrice(compareAt)}</s>}
    </span>
  )
}

export function QuantityStepper({ value, onChange, max = 10, size = 'md', label }: { value: number; onChange: (v: number) => void; max?: number; size?: 'sm' | 'md'; label?: string }) {
  const h = size === 'sm' ? 'h-9' : 'h-12'
  return (
    <div className={cn('inline-flex items-center rounded-xl border border-line bg-surface', h)} role="group" aria-label={label}>
      <button type="button" className="grid h-full w-10 place-items-center text-ink-soft hover:text-ink disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="-">
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className="grid h-full w-10 place-items-center text-ink-soft hover:text-ink disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="+">
        <Plus className="size-4" />
      </button>
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="size-3 rtl:rotate-180" />}
          {item.to ? (
            <Link to={item.to} className="hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span className="text-ink-soft" aria-current="page">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function Accordion({ items, defaultOpen = 0 }: { items: { id: number | string; title: ReactNode; content: ReactNode }[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen)
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <div key={item.id}>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-4 py-5 text-start font-semibold"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
          >
            <span>{item.title}</span>
            <ChevronDown className={cn('size-5 shrink-0 text-muted transition-transform', open === i && 'rotate-180')} />
          </button>
          <div className={cn('grid transition-all duration-300', open === i ? 'grid-rows-[1fr] pb-5 opacity-100' : 'grid-rows-[0fr] opacity-0')}>
            <div className="overflow-hidden text-ink-soft leading-relaxed">{item.content}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      {icon && <div className="grid size-16 place-items-center rounded-full bg-sand text-muted">{icon}</div>}
      <p className="font-display text-xl">{title}</p>
      {children}
    </div>
  )
}

export function SectionHeading({ eyebrow, title, action, className }: { eyebrow?: string; title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="font-display text-3xl leading-tight md:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function Pagination({ page, count, pageSize, onChange }: { page: number; count: number; pageSize: number; onChange: (p: number) => void }) {
  const pages = Math.ceil(count / pageSize)
  if (pages <= 1) return null
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
  return (
    <nav className="mt-12 flex items-center justify-center gap-1.5" aria-label="pagination">
      {nums.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <button
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn('size-10 rounded-full text-sm font-semibold transition', p === page ? 'bg-ink text-bg' : 'hover:bg-sand')}
          >
            {p}
          </button>
        </span>
      ))}
    </nav>
  )
}
