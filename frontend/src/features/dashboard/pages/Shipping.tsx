import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiErrorMessage } from '@/api/client'
import type { AdminWilaya } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

import { dash, useAll } from '../api'
import { PageHeader, Table, Toggle } from '../ui'

type Edit = Partial<Pick<AdminWilaya, 'home_price' | 'desk_price' | 'delivery_days' | 'is_active'>>

export function ShippingPage() {
  const qc = useQueryClient()
  const { data: wilayas, isLoading } = useAll<AdminWilaya>('wilayas')
  const [edits, setEdits] = useState<Record<number, Edit>>({})
  const [bulk, setBulk] = useState({ home: '', desk: '' })
  const dirty = Object.keys(edits).length

  const save = useMutation({
    mutationFn: () => dash.action('wilayas/bulk/', Object.entries(edits).map(([id, e]) => ({ id: Number(id), ...e }))),
    onSuccess: () => {
      setEdits({})
      qc.invalidateQueries({ queryKey: ['dash', 'wilayas'] })
      qc.invalidateQueries({ queryKey: ['wilayas'] })
      toast.success('Tarifs enregistrés')
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })

  const val = <K extends keyof Edit>(w: AdminWilaya, k: K) => (edits[w.id]?.[k] !== undefined ? edits[w.id]![k] : w[k])
  const set = (w: AdminWilaya, patch: Edit) => setEdits((all) => ({ ...all, [w.id]: { ...all[w.id], ...patch } }))
  const applyAll = () => {
    if (!wilayas) return
    const next = { ...edits }
    for (const w of wilayas) {
      next[w.id] = { ...next[w.id], ...(bulk.home ? { home_price: Number(bulk.home) } : {}), ...(bulk.desk ? { desk_price: Number(bulk.desk) } : {}) }
    }
    setEdits(next)
  }

  return (
    <div>
      <PageHeader
        title="Livraison"
        subtitle="Prix à domicile et stop-desk par wilaya — affichés sur les fiches produit et au paiement."
        actions={<Button onClick={() => save.mutate()} loading={save.isPending} disabled={!dirty}>Enregistrer {dirty ? `(${dirty})` : ''}</Button>}
      />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4 text-sm">
        <span className="font-medium">Appliquer à toutes :</span>
        <input className="input h-9 w-32" type="number" placeholder="Domicile DA" value={bulk.home} onChange={(e) => setBulk({ ...bulk, home: e.target.value })} aria-label="Prix domicile pour toutes" />
        <input className="input h-9 w-32" type="number" placeholder="Stop-desk DA" value={bulk.desk} onChange={(e) => setBulk({ ...bulk, desk: e.target.value })} aria-label="Prix stop-desk pour toutes" />
        <Button size="sm" variant="outline" onClick={applyAll} disabled={!bulk.home && !bulk.desk}>Appliquer</Button>
      </div>
      <Table head={['Wilaya', 'Domicile (DA)', 'Stop-desk (DA)', 'Délai', 'Active']} empty={!isLoading && !wilayas?.length}>
        {wilayas?.map((w) => (
          <tr key={w.id} className={cn(edits[w.id] && 'bg-accent/5')}>
            <td className="px-4 py-2">
              <span className="font-medium">{String(w.code).padStart(2, '0')} - {w.name_fr}</span>
              <span className="ms-2 text-xs text-muted" dir="rtl">{w.name_ar}</span>
            </td>
            <td className="px-4 py-2">
              <input className="input h-9 w-28 text-sm tabular-nums" type="number" min={0} value={val(w, 'home_price') ?? ''} onChange={(e) => set(w, { home_price: Number(e.target.value) })} aria-label={`Domicile ${w.name_fr}`} />
            </td>
            <td className="px-4 py-2">
              <input className="input h-9 w-28 text-sm tabular-nums" type="number" min={0} placeholder="Indispo." value={val(w, 'desk_price') ?? ''} onChange={(e) => set(w, { desk_price: e.target.value === '' ? null : Number(e.target.value) })} aria-label={`Stop-desk ${w.name_fr}`} />
            </td>
            <td className="px-4 py-2">
              <input className="input h-9 w-24 text-sm" value={val(w, 'delivery_days') ?? ''} onChange={(e) => set(w, { delivery_days: e.target.value })} aria-label={`Délai ${w.name_fr}`} />
            </td>
            <td className="px-4 py-2">
              <Toggle checked={!!val(w, 'is_active')} onChange={(v) => set(w, { is_active: v })} label={`Active ${w.name_fr}`} />
            </td>
          </tr>
        ))}
      </Table>
    </div>
  )
}
