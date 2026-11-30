import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Banknote, Clock, ShoppingCart, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { AdminOrder, DashboardStats, Paginated } from '@/api/types'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatDate, formatPrice } from '@/lib/format'

import { dash } from '../api'
import { PageHeader, Panel, STATUS_LABELS, STATUS_ORDER, StatCard, StatusBadge, Tabs } from '../ui'

const compact = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString('fr-FR'))

type Metric = 'revenue' | 'orders'

function DailyChart({ data }: { data: DashboardStats['daily'] }) {
  const [metric, setMetric] = useState<Metric>('revenue')
  const [table, setTable] = useState(false)
  const rows = data.map((d) => ({ ...d, label: formatDate(d.date, { day: '2-digit', month: 'short' }) }))
  const fmt = (v: number) => (metric === 'revenue' ? formatPrice(v) : `${v} commande${v > 1 ? 's' : ''}`)

  return (
    <Panel
      title={metric === 'revenue' ? "Chiffre d'affaires par jour (14 jours)" : 'Commandes par jour (14 jours)'}
      action={
        <div className="flex items-center gap-2">
          <button className="text-xs font-semibold text-muted underline underline-offset-4" onClick={() => setTable(!table)}>
            {table ? 'Graphique' : 'Tableau'}
          </button>
          <div className="w-full sm:w-56">
            <Tabs<Metric> value={metric} onChange={setMetric} items={[{ value: 'revenue', label: 'CA' }, { value: 'orders', label: 'Commandes' }]} />
          </div>
        </div>
      }
    >
      {table ? (
        <div className="max-h-72 overflow-y-auto text-sm">
          <table className="w-full">
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.date}>
                  <td className="py-2 text-muted">{r.label}</td>
                  <td className="py-2 text-end tabular-nums">{r.orders}</td>
                  <td className="py-2 text-end tabular-nums">{formatPrice(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="30%">
              <CartesianGrid vertical={false} stroke="var(--grid)" strokeWidth={1} />
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'var(--line)' }} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickFormatter={compact} width={44} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: 'var(--sand)' }}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)', fontSize: 12 }}
                labelStyle={{ color: 'var(--muted)', marginBottom: 4 }}
                formatter={(v) => [fmt(Number(v)), metric === 'revenue' ? 'CA' : 'Commandes']}
              />
              <Bar dataKey={metric} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}

export function OverviewPage() {
  const { data: s, isLoading } = useQuery({ queryKey: ['dash-stats'], queryFn: dash.stats, refetchInterval: 60_000 })
  const { data: recent } = useQuery({ queryKey: ['dash', 'orders', 'recent'], queryFn: () => dash.list<Paginated<AdminOrder>>('orders', { page_size: 6 }) })
  if (isLoading || !s) return <PageSpinner />
  const totalStatus = STATUS_ORDER.reduce((n, k) => n + (s.status_counts[k] ?? 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader title="Vue d'ensemble" subtitle="Activité de la boutique en temps réel" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="À confirmer" value={s.pending_orders} hint={`${s.orders_today} commande(s) aujourd'hui`} icon={<Clock className="size-5" />} tone={s.pending_orders ? 'alert' : 'default'} />
        <StatCard label="CA (30 jours, hors annulées)" value={formatPrice(s.revenue_30d)} hint={`Livré : ${formatPrice(s.delivered_revenue_30d)}`} icon={<Banknote className="size-5" />} />
        <StatCard label="Commandes (30 jours)" value={s.orders_30d} hint={s.orders_30d ? `Panier moyen ${formatPrice(Math.round(s.revenue_30d / s.orders_30d))}` : undefined} icon={<ShoppingCart className="size-5" />} />
        <StatCard label="Stock faible (≤ 2)" value={s.low_stock_variants} hint={`${s.customers} client(s) inscrit(s)`} icon={s.low_stock_variants ? <AlertTriangle className="size-5" /> : <Users className="size-5" />} tone={s.low_stock_variants ? 'alert' : 'default'} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <DailyChart data={s.daily} />
        <Panel title="Commandes par statut">
          <ul className="space-y-3">
            {STATUS_ORDER.map((k) => {
              const n = s.status_counts[k] ?? 0
              return (
                <li key={k}>
                  <Link to={`/dashboard/commandes?status=${k}`} className="flex items-center justify-between gap-3 text-sm hover:underline">
                    <StatusBadge status={k} />
                    <span className="font-semibold tabular-nums">{n}</span>
                  </Link>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-sand">
                    <div className="h-full rounded-full bg-ink-soft" style={{ width: totalStatus ? `${(n / totalStatus) * 100}%` : 0 }} aria-label={`${STATUS_LABELS[k]} ${n}`} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Dernières commandes" action={<Link to="/dashboard/commandes" className="text-xs font-semibold underline underline-offset-4">Tout voir</Link>}>
          <ul className="divide-y divide-line text-sm">
            {recent?.results.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-semibold">{o.number} · {o.full_name}</span>
                  <span className="text-xs text-muted">{o.wilaya_name} · {formatDate(o.created_at, { dateStyle: 'short', timeStyle: 'short' })}</span>
                </span>
                <span className="flex items-center gap-3">
                  <StatusBadge status={o.status} />
                  <span className="w-24 text-end font-semibold tabular-nums">{formatPrice(o.total)}</span>
                </span>
              </li>
            ))}
            {!recent?.results.length && <li className="py-6 text-center text-muted">Aucune commande pour l'instant.</li>}
          </ul>
        </Panel>
        <Panel title="Meilleures ventes (30 jours)">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="pb-2 text-start font-medium">Produit</th>
                <th className="pb-2 text-end font-medium">Unités</th>
                <th className="pb-2 text-end font-medium">CA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {s.top_products.map((p) => (
                <tr key={`${p.product_id}-${p.product_name}`}>
                  <td className="py-2.5">{p.product_id ? <Link className="hover:underline" to={`/dashboard/produits/${p.product_id}`}>{p.product_name}</Link> : p.product_name}</td>
                  <td className="py-2.5 text-end tabular-nums">{p.units}</td>
                  <td className="py-2.5 text-end tabular-nums">{formatPrice(p.revenue)}</td>
                </tr>
              ))}
              {!s.top_products.length && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-muted">Pas encore de ventes.</td>
                </tr>
              )}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  )
}
