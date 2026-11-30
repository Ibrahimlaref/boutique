import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle, Phone, Printer } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { apiErrorMessage } from '@/api/client'
import type { AdminOrder, OrderStatus } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { TextArea, TextInput } from '@/components/ui/Field'
import { Pagination } from '@/components/ui/misc'
import { formatDate, formatPhone, formatPrice } from '@/lib/format'
import { whatsappLink } from '@/lib/hooks'

import { dash, usePaged } from '../api'
import { PageHeader, SearchBox, STATUS_LABELS, STATUS_ORDER, StatusBadge, Table, Tabs } from '../ui'

const PAGE_SIZE = 20

/** Suggested next steps in the order pipeline. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  returned: ['confirmed'],
  cancelled: ['new'],
}

function printSlip(o: AdminOrder) {
  const w = window.open('', '_blank', 'width=720,height=900')
  if (!w) return
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.number)}</title>
  <style>body{font-family:system-ui,sans-serif;padding:32px;color:#111}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left;font-size:13px}.r{text-align:right}.box{border:1px solid #ccc;border-radius:8px;padding:12px;margin-top:16px;font-size:14px}</style></head><body>
  <h1>Bon de livraison ${esc(o.number)}</h1><p>${esc(formatDate(o.created_at, { dateStyle: 'long', timeStyle: 'short' }))}</p>
  <div class="box"><strong>${esc(o.full_name)}</strong><br>${esc(formatPhone(o.phone))}<br>${esc([o.address, o.commune, `${o.wilaya_code} - ${o.wilaya_name}`].filter(Boolean).join(', '))}<br>Livraison : ${o.delivery_type === 'desk' ? 'Stop-desk' : 'À domicile'}</div>
  <table><tr><th>Article</th><th>SKU</th><th class="r">Qté</th><th class="r">Total</th></tr>
  ${o.items.map((i) => `<tr><td>${esc(i.product_name)} ${esc([i.color_name, i.size_label].filter(Boolean).join(' / '))}</td><td>${esc(i.sku)}</td><td class="r">${i.quantity}</td><td class="r">${esc(formatPrice(i.line_total))}</td></tr>`).join('')}
  <tr><td colspan="3" class="r">Livraison</td><td class="r">${esc(formatPrice(o.shipping_cost))}</td></tr>
  ${o.discount ? `<tr><td colspan="3" class="r">Réduction</td><td class="r">-${esc(formatPrice(o.discount))}</td></tr>` : ''}
  <tr><th colspan="3" class="r">À encaisser</th><th class="r">${esc(formatPrice(o.total))}</th></tr></table>
  ${o.customer_note ? `<div class="box">Note client : ${esc(o.customer_note)}</div>` : ''}
  <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

function OrderDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  const qc = useQueryClient()
  const { data: o } = useQuery({ queryKey: ['dash', 'orders', id], queryFn: () => dash.get<AdminOrder>('orders', id!), enabled: !!id })
  const [note, setNote] = useState('')
  const [form, setForm] = useState<{ admin_note: string; tracking_number: string } | null>(null)
  const current = form ?? (o ? { admin_note: o.admin_note ?? '', tracking_number: o.tracking_number ?? '' } : null)

  const refresh = (data: AdminOrder) => {
    qc.setQueryData(['dash', 'orders', id], data)
    qc.invalidateQueries({ queryKey: ['dash', 'orders'] })
    qc.invalidateQueries({ queryKey: ['dash-stats'] })
  }
  const setStatus = useMutation({
    mutationFn: (status: OrderStatus) => dash.action<AdminOrder>(`orders/${id}/status/`, { status, note }),
    onSuccess: (data) => {
      refresh(data)
      setNote('')
      toast.success(`Statut : ${STATUS_LABELS[data.status]}`)
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  const save = useMutation({
    mutationFn: () => dash.update<AdminOrder>('orders', id!, current),
    onSuccess: (data) => {
      refresh(data)
      setForm(null)
      toast.success('Enregistré')
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })

  return (
    <Drawer open={!!id} onClose={() => { setForm(null); onClose() }} title={o ? `Commande ${o.number}` : '…'} className="max-w-xl">
      {o && current && (
        <div className="space-y-6 p-5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={o.status} />
            <span className="text-muted">{formatDate(o.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>
          </div>

          <div className="card space-y-2 p-4">
            <p className="text-base font-semibold">{o.full_name}</p>
            <p className="tabular-nums">{formatPhone(o.phone)}</p>
            <p className="text-ink-soft">{[o.address, o.commune, `${String(o.wilaya_code).padStart(2, '0')} - ${o.wilaya_name}`].filter(Boolean).join(', ')}</p>
            <p className="text-ink-soft">{o.delivery_type === 'desk' ? 'Stop-desk' : 'Livraison à domicile'}</p>
            {o.customer_note && <p className="rounded-lg bg-sand p-2">📝 {o.customer_note}</p>}
            {o.user_email && <p className="text-xs text-muted">Compte : {o.user_email}</p>}
            <div className="flex gap-2 pt-2">
              <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold hover:border-ink">
                <Phone className="size-3.5" /> Appeler
              </a>
              <a href={whatsappLink('213' + o.phone.slice(1), `Bonjour ${o.full_name}, nous vous contactons au sujet de votre commande ${o.number}.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold hover:border-ink">
                <MessageCircle className="size-3.5" /> WhatsApp
              </a>
              <button onClick={() => printSlip(o)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold hover:border-ink">
                <Printer className="size-3.5" /> Bon
              </button>
            </div>
          </div>

          <ul className="divide-y divide-line">
            {o.items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 py-2.5">
                <img src={it.image ?? ''} alt="" className="size-12 rounded-lg bg-sand object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{it.product_name}</span>
                  <span className="text-xs text-muted">{[it.color_name, it.size_label, it.sku].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="tabular-nums">×{it.quantity}</span>
                <span className="w-24 text-end font-semibold tabular-nums">{formatPrice(it.line_total)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-line pt-3">
            <div className="flex justify-between"><span className="text-muted">Sous-total</span><span className="tabular-nums">{formatPrice(o.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Livraison</span><span className="tabular-nums">{formatPrice(o.shipping_cost)}</span></div>
            {!!o.discount && <div className="flex justify-between text-success"><span>Réduction ({o.coupon_code})</span><span className="tabular-nums">−{formatPrice(o.discount)}</span></div>}
            <div className="flex justify-between text-base font-bold"><span>À encaisser</span><span className="tabular-nums">{formatPrice(o.total)}</span></div>
          </div>

          <div className="card space-y-3 p-4">
            <p className="font-semibold">Changer le statut</p>
            <TextInput placeholder="Note (facultatif) : ex. client injoignable" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {NEXT[o.status].map((s) => (
                <Button key={s} size="sm" variant={s === 'cancelled' || s === 'returned' ? 'outline' : 'primary'} loading={setStatus.isPending && setStatus.variables === s} onClick={() => setStatus.mutate(s)}>
                  → {STATUS_LABELS[s]}
                </Button>
              ))}
              <select className="input h-9 w-auto text-xs" value="" onChange={(e) => e.target.value && setStatus.mutate(e.target.value as OrderStatus)} aria-label="Autre statut">
                <option value="">Autre…</option>
                {STATUS_ORDER.filter((s) => s !== o.status).map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted">Annuler ou retourner remet les articles en stock.</p>
          </div>

          <div className="space-y-3">
            <TextInput label="N° de suivi transporteur" value={current.tracking_number} onChange={(e) => setForm({ ...current, tracking_number: e.target.value })} />
            <TextArea label="Note interne" rows={2} value={current.admin_note} onChange={(e) => setForm({ ...current, admin_note: e.target.value })} />
            <Button size="sm" variant="outline" onClick={() => save.mutate()} loading={save.isPending} disabled={!form}>Enregistrer</Button>
          </div>

          <div>
            <p className="mb-2 font-semibold">Historique</p>
            <ol className="space-y-2 border-s-2 border-line ps-4">
              {o.history.map((h, i) => (
                <li key={i} className="text-xs">
                  <span className="font-semibold">{STATUS_LABELS[h.to_status as OrderStatus] ?? h.to_status}</span>
                  <span className="text-muted"> · {formatDate(h.created_at, { dateStyle: 'short', timeStyle: 'short' })}{h.changed_by ? ` · ${h.changed_by}` : ''}</span>
                  {h.note && <p className="text-ink-soft">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Drawer>
  )
}

export function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<number | null>(null)
  const { data: stats } = useQuery({ queryKey: ['dash-stats'], queryFn: dash.stats })
  const { data, isLoading } = usePaged<AdminOrder>('orders', { status: status || undefined, search: search || undefined, page, page_size: PAGE_SIZE })

  return (
    <div>
      <PageHeader title="Commandes" subtitle="Confirmez par téléphone, expédiez, suivez la livraison." actions={<SearchBox placeholder="N°, téléphone, nom…" onChange={(v) => { setSearch(v); setPage(1) }} />} />
      <Tabs
        value={status}
        onChange={(v) => { setParams(v ? { status: v } : {}); setPage(1) }}
        items={[{ value: '', label: 'Toutes' }, ...STATUS_ORDER.map((s) => ({ value: s, label: `${STATUS_LABELS[s]} (${stats?.status_counts[s] ?? 0})` }))]}
      />
      <Table head={['N°', 'Date', 'Client', 'Wilaya', 'Livraison', 'Total', 'Statut']} empty={!isLoading && !data?.results.length}>
        {data?.results.map((o) => (
          <tr key={o.id} className="cursor-pointer hover:bg-sand/50" onClick={() => setOpenId(o.id)}>
            <td className="px-4 py-3 font-semibold">{o.number}</td>
            <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(o.created_at, { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td className="px-4 py-3">
              <span className="block font-medium">{o.full_name}</span>
              <span className="text-xs text-muted tabular-nums">{formatPhone(o.phone)}</span>
            </td>
            <td className="px-4 py-3">{String(o.wilaya_code).padStart(2, '0')} - {o.wilaya_name}</td>
            <td className="px-4 py-3 text-muted">{o.delivery_type === 'desk' ? 'Stop-desk' : 'Domicile'}</td>
            <td className="px-4 py-3 font-semibold tabular-nums">{formatPrice(o.total)}</td>
            <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
          </tr>
        ))}
      </Table>
      {data && <Pagination page={page} count={data.count} pageSize={PAGE_SIZE} onChange={setPage} />}
      <OrderDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}
