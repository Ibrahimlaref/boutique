import { Mail, MessageCircle, Phone } from 'lucide-react'
import { useState } from 'react'

import type { AdminClaim, AdminMessage } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Badge, Pagination } from '@/components/ui/misc'
import { formatDate, formatPhone } from '@/lib/format'
import { whatsappLink } from '@/lib/hooks'

import { useCrud, usePaged } from '../api'
import { PageHeader, Tabs } from '../ui'

const CLAIM_TYPES: Record<string, string> = { exchange: 'Échange', return: 'Retour', complaint: 'Réclamation', other: 'Autre' }
const CLAIM_STATUS: Record<string, { label: string; tone: 'accent' | 'warning' | 'success' }> = {
  open: { label: 'Ouverte', tone: 'accent' },
  in_progress: { label: 'En cours', tone: 'warning' },
  resolved: { label: 'Résolue', tone: 'success' },
}

function Claims() {
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const { data } = usePaged<AdminClaim>('claims', { status: status || undefined, page })
  const { save } = useCrud('claims')
  return (
    <>
      <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1) }} items={[{ value: 'open', label: 'Ouvertes' }, { value: 'in_progress', label: 'En cours' }, { value: 'resolved', label: 'Résolues' }, { value: '', label: 'Toutes' }]} />
      <div className="space-y-3">
        {data?.results.map((c) => (
          <article key={c.id} className="card space-y-3 p-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="dark">{CLAIM_TYPES[c.claim_type]}</Badge>
              <Badge tone={CLAIM_STATUS[c.status].tone}>{CLAIM_STATUS[c.status].label}</Badge>
              {c.order_number && <span className="font-mono text-xs">{c.order_number}</span>}
              <span className="ms-auto text-xs text-muted">{formatDate(c.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
            <p className="font-semibold">{c.full_name} · <span className="font-normal tabular-nums">{formatPhone(c.phone)}</span></p>
            <p className="whitespace-pre-line text-ink-soft">{c.message}</p>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink"><Phone className="size-3.5" /> Appeler</a>
              <a href={whatsappLink('213' + c.phone.slice(1), `Bonjour ${c.full_name}, `)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink"><MessageCircle className="size-3.5" /> WhatsApp</a>
              {c.status !== 'in_progress' && c.status !== 'resolved' && <Button size="sm" variant="outline" onClick={() => save.mutate({ id: c.id, body: { status: 'in_progress' } })}>Prendre en charge</Button>}
              {c.status !== 'resolved' && <Button size="sm" onClick={() => save.mutate({ id: c.id, body: { status: 'resolved' } })}>Marquer résolue</Button>}
            </div>
          </article>
        ))}
        {data && !data.results.length && <p className="card p-10 text-center text-muted">Aucune demande.</p>}
      </div>
      {data && <Pagination page={page} count={data.count} pageSize={12} onChange={setPage} />}
    </>
  )
}

function Messages() {
  const [page, setPage] = useState(1)
  const { data } = usePaged<AdminMessage>('messages', { page })
  const { save, remove } = useCrud('messages')
  return (
    <>
      <div className="space-y-3">
        {data?.results.map((m) => (
          <article key={m.id} className={`card space-y-2 p-5 text-sm ${m.is_read ? 'opacity-70' : ''}`}>
            <div className="flex flex-wrap items-center gap-2">
              {!m.is_read && <Badge tone="accent">Nouveau</Badge>}
              <span className="font-semibold">{m.name}</span>
              {m.subject && <span className="text-ink-soft">— {m.subject}</span>}
              <span className="ms-auto text-xs text-muted">{formatDate(m.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
            <p className="whitespace-pre-line text-ink-soft">{m.message}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {m.phone && <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="size-3.5" /> {formatPhone(m.phone)}</a>}
              {m.email && <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="size-3.5" /> {m.email}</a>}
              <span className="ms-auto flex gap-2">
                <Button size="sm" variant="outline" onClick={() => save.mutate({ id: m.id, body: { is_read: !m.is_read } })}>{m.is_read ? 'Non lu' : 'Marquer lu'}</Button>
                <Button size="sm" variant="ghost" onClick={() => remove.mutate(m.id)}>Supprimer</Button>
              </span>
            </div>
          </article>
        ))}
        {data && !data.results.length && <p className="card p-10 text-center text-muted">Aucun message.</p>}
      </div>
      {data && <Pagination page={page} count={data.count} pageSize={12} onChange={setPage} />}
    </>
  )
}

export function InboxPage() {
  const [tab, setTab] = useState<'claims' | 'messages'>('claims')
  return (
    <div>
      <PageHeader title="Réclamations & messages" subtitle="Échanges, retours et messages du formulaire de contact." />
      <div className="max-w-sm">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'claims', label: 'Échanges & réclamations' }, { value: 'messages', label: 'Messages' }]} />
      </div>
      {tab === 'claims' ? <Claims /> : <Messages />}
    </div>
  )
}
