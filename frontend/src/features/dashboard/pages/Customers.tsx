import { useState } from 'react'

import type { AdminCustomer } from '@/api/types'
import { Pagination } from '@/components/ui/misc'
import { formatDate, formatPhone, formatPrice } from '@/lib/format'

import { usePaged } from '../api'
import { PageHeader, SearchBox, Table } from '../ui'

export function CustomersPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { data, isLoading } = usePaged<AdminCustomer>('customers', { search: search || undefined, page })
  return (
    <div>
      <PageHeader title="Clients" subtitle="Comptes clients inscrits (les commandes invitées n'apparaissent pas ici)." actions={<SearchBox placeholder="Email, nom, téléphone…" onChange={(v) => { setSearch(v); setPage(1) }} />} />
      <Table head={['Client', 'Téléphone', 'Inscrit le', 'Commandes', 'Total livré']} empty={!isLoading && !data?.results.length}>
        {data?.results.map((c) => (
          <tr key={c.id}>
            <td className="px-4 py-3">
              <span className="block font-medium">{[c.first_name, c.last_name].filter(Boolean).join(' ') || '—'}</span>
              <span className="text-xs text-muted">{c.email}</span>
            </td>
            <td className="px-4 py-3 tabular-nums">{c.phone ? formatPhone(c.phone) : '—'}</td>
            <td className="px-4 py-3 text-muted">{formatDate(c.date_joined)}</td>
            <td className="px-4 py-3 tabular-nums">{c.order_count}</td>
            <td className="px-4 py-3 tabular-nums">{formatPrice(c.total_spent ?? 0)}</td>
          </tr>
        ))}
      </Table>
      {data && <Pagination page={page} count={data.count} pageSize={12} onChange={setPage} />}
    </div>
  )
}
