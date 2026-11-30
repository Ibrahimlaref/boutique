import { Check, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import type { AdminReview } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Badge, Pagination, Stars } from '@/components/ui/misc'
import { formatDate } from '@/lib/format'

import { useCrud, usePaged } from '../api'
import { PageHeader, Tabs } from '../ui'

export function ReviewsPage() {
  const [filter, setFilter] = useState<'false' | 'true' | ''>('false')
  const [page, setPage] = useState(1)
  const { data } = usePaged<AdminReview>('reviews', { is_approved: filter || undefined, page })
  const { save, remove } = useCrud('reviews')

  return (
    <div>
      <PageHeader title="Avis clients" subtitle="Les avis sont publiés après validation." />
      <Tabs value={filter} onChange={(v) => { setFilter(v); setPage(1) }} items={[{ value: 'false', label: 'À valider' }, { value: 'true', label: 'Publiés' }, { value: '', label: 'Tous' }]} />
      <div className="space-y-3">
        {data?.results.map((r) => (
          <article key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} />
                <Link to={`/produit/${r.product_slug}`} target="_blank" className="text-sm font-semibold hover:underline">{r.product_name}</Link>
                {r.is_verified && <Badge tone="success">Achat vérifié</Badge>}
                {r.is_approved ? <Badge tone="dark">Publié</Badge> : <Badge tone="warning">En attente</Badge>}
              </div>
              {r.title && <p className="font-semibold">{r.title}</p>}
              <p className="text-sm text-ink-soft">{r.comment}</p>
              <p className="text-xs text-muted">{r.author_name}{r.city && ` · ${r.city}`} · {formatDate(r.created_at)}</p>
            </div>
            <div className="flex gap-2">
              {r.is_approved ? (
                <Button size="sm" variant="outline" icon={<X className="size-4" />} onClick={() => save.mutate({ id: r.id, body: { is_approved: false } })}>Dépublier</Button>
              ) : (
                <Button size="sm" icon={<Check className="size-4" />} onClick={() => save.mutate({ id: r.id, body: { is_approved: true } })}>Publier</Button>
              )}
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => confirm('Supprimer cet avis ?') && remove.mutate(r.id)} aria-label="Supprimer" />
            </div>
          </article>
        ))}
        {data && !data.results.length && <p className="card p-10 text-center text-sm text-muted">Aucun avis.</p>}
      </div>
      {data && <Pagination page={page} count={data.count} pageSize={12} onChange={setPage} />}
    </div>
  )
}
