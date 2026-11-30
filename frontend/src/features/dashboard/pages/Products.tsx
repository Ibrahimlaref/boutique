import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import type { AdminCategory, AdminProduct } from '@/api/types'
import { ButtonLink } from '@/components/ui/Button'
import { Badge, Pagination } from '@/components/ui/misc'
import { formatPrice } from '@/lib/format'

import { useAll, usePaged } from '../api'
import { PageHeader, SearchBox, Table } from '../ui'

const PAGE_SIZE = 20

export function ProductsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [ordering, setOrdering] = useState('-created_at')
  const [page, setPage] = useState(1)
  const { data: categories } = useAll<AdminCategory>('categories')
  const { data, isLoading } = usePaged<AdminProduct>('products', { search: search || undefined, category: category || undefined, ordering, page, page_size: PAGE_SIZE })

  return (
    <div>
      <PageHeader
        title="Produits"
        subtitle={data ? `${data.count} produit(s)` : undefined}
        actions={
          <>
            <SearchBox placeholder="Nom, référence, SKU…" onChange={(v) => { setSearch(v); setPage(1) }} />
            <select className="input h-10 w-auto text-sm" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} aria-label="Catégorie">
              <option value="">Toutes catégories</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
            </select>
            <select className="input h-10 w-auto text-sm" value={ordering} onChange={(e) => setOrdering(e.target.value)} aria-label="Tri">
              <option value="-created_at">Plus récents</option>
              <option value="total_stock">Stock croissant</option>
              <option value="-sales_count">Meilleures ventes</option>
              <option value="price">Prix croissant</option>
            </select>
            <ButtonLink to="/dashboard/produits/nouveau" size="md"><Plus className="size-4" /> Nouveau produit</ButtonLink>
          </>
        }
      />
      <Table head={['Produit', 'Catégorie', 'Prix', 'Stock', 'Ventes', 'Statut']} empty={!isLoading && !data?.results.length}>
        {data?.results.map((p) => (
          <tr key={p.id} className="cursor-pointer hover:bg-sand/50" onClick={() => navigate(`/dashboard/produits/${p.id}`)}>
            <td className="px-4 py-3">
              <Link to={`/dashboard/produits/${p.id}`} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                <img src={p.images[0]?.image ?? ''} alt="" className="size-11 rounded-lg bg-sand object-cover" />
                <span>
                  <span className="block font-medium">{p.name_fr}</span>
                  <span className="text-xs text-muted">{p.reference}</span>
                </span>
              </Link>
            </td>
            <td className="px-4 py-3 text-ink-soft">{p.category_name}</td>
            <td className="px-4 py-3 tabular-nums">
              {formatPrice(p.price)}
              {p.compare_at_price && <s className="ms-2 text-xs text-muted">{formatPrice(p.compare_at_price)}</s>}
            </td>
            <td className="px-4 py-3 tabular-nums">
              <span className={p.total_stock === 0 ? 'font-semibold text-danger' : p.total_stock <= 5 ? 'font-semibold text-warning' : ''}>{p.total_stock ?? 0}</span>
            </td>
            <td className="px-4 py-3 tabular-nums">{p.sales_count}</td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-1">
                {p.is_active ? <Badge tone="success">En ligne</Badge> : <Badge>Masqué</Badge>}
                {p.is_featured && <Badge tone="dark">Vedette</Badge>}
                {p.is_new && <Badge tone="accent">Nouveau</Badge>}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {data && <Pagination page={page} count={data.count} pageSize={PAGE_SIZE} onChange={setPage} />}
    </div>
  )
}
