import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Drawer'
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field'

import { toBody, useAll, useCrud } from './api'
import { ImageInput, Table, Toggle } from './ui'

export type FieldDef = {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'number' | 'bool' | 'image' | 'select' | 'color' | 'datetime'
  options?: { value: string | number; label: string }[]
  rtl?: boolean
  hint?: string
  half?: boolean
}

type Row = Record<string, unknown> & { id: number }

/** Form for a FieldDef list; images are only sent when a new file is picked. */
export function AutoForm({ fields, initial, onSubmit, loading }: { fields: FieldDef[]; initial: Record<string, unknown>; onSubmit: (v: Record<string, unknown>) => void; loading?: boolean }) {
  const [values, setValues] = useState<Record<string, unknown>>(initial)
  const set = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }))

  return (
    <form
      className="grid grid-cols-2 gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const out: Record<string, unknown> = {}
        for (const f of fields) {
          const v = values[f.name]
          if (f.type === 'image') {
            if (v instanceof File) out[f.name] = v
            continue
          }
          if (f.type === 'number') out[f.name] = v === '' || v == null ? null : Number(v)
          else if (f.type === 'datetime') out[f.name] = v ? new Date(String(v)).toISOString() : null
          else out[f.name] = v ?? (f.type === 'bool' ? false : '')
        }
        onSubmit(out)
      }}
    >
      {fields.map((f) => {
        const v = values[f.name]
        const wrap = f.half ? 'col-span-2 sm:col-span-1' : 'col-span-2'
        const dir = f.rtl ? 'rtl' : undefined
        switch (f.type) {
          case 'textarea':
            return <TextArea key={f.name} wrapperClassName={wrap} label={f.label} dir={dir} rows={3} value={String(v ?? '')} onChange={(e) => set(f.name, e.target.value)} />
          case 'bool':
            return (
              <div key={f.name} className={`${wrap} flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm`}>
                {f.label}
                <Toggle checked={!!v} onChange={(x) => set(f.name, x)} label={f.label} />
              </div>
            )
          case 'image':
            return (
              <div key={f.name} className={wrap}>
                <ImageInput label={f.label} value={typeof v === 'string' ? v : null} onChange={(file) => set(f.name, file)} aspect="aspect-[16/7]" />
              </div>
            )
          case 'select':
            return (
              <SelectInput key={f.name} wrapperClassName={wrap} label={f.label} value={String(v ?? '')} onChange={(e) => set(f.name, e.target.value)}>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </SelectInput>
            )
          case 'color':
            return (
              <div key={f.name} className={wrap}>
                <span className="mb-1.5 block text-sm font-medium text-ink-soft">{f.label}</span>
                <div className="flex gap-2">
                  <input type="color" className="h-11 w-14 cursor-pointer rounded-lg border border-line" value={String(v || '#000000')} onChange={(e) => set(f.name, e.target.value)} aria-label={f.label} />
                  <input className="input" value={String(v ?? '')} onChange={(e) => set(f.name, e.target.value)} aria-label={f.label} />
                </div>
              </div>
            )
          case 'datetime':
            return <TextInput key={f.name} wrapperClassName={wrap} label={f.label} type="datetime-local" value={v ? String(v).slice(0, 16) : ''} onChange={(e) => set(f.name, e.target.value)} />
          default:
            return <TextInput key={f.name} wrapperClassName={wrap} label={f.label} hint={f.hint} dir={dir} type={f.type === 'number' ? 'number' : 'text'} value={v == null ? '' : String(v)} onChange={(e) => set(f.name, e.target.value)} />
        }
      })}
      <div className="col-span-2 flex justify-end pt-2">
        <Button type="submit" loading={loading}>Enregistrer</Button>
      </div>
    </form>
  )
}

/** Table + create/edit modal + delete for an unpaginated dashboard resource. */
export function CrudSection<T extends Row>({
  resource,
  title,
  fields,
  columns,
  defaults = {},
  canCreate = true,
  canDelete = true,
}: {
  resource: string
  title: string
  fields: FieldDef[]
  columns: { label: string; render: (row: T) => ReactNode }[]
  defaults?: Record<string, unknown>
  canCreate?: boolean
  canDelete?: boolean
}) {
  const { data, isLoading } = useAll<T>(resource)
  const rows = Array.isArray(data) ? data : ((data as unknown as { results?: T[] })?.results ?? [])
  const { save, remove } = useCrud(resource)
  const [editing, setEditing] = useState<T | 'new' | null>(null)

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {canCreate && <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>Ajouter</Button>}
      </div>
      <Table head={[...columns.map((c) => c.label), '']} empty={!isLoading && !rows.length}>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-sand/40">
            {columns.map((c) => <td key={c.label} className="px-4 py-3">{c.render(row)}</td>)}
            <td className="px-4 py-3 text-end whitespace-nowrap">
              <button className="rounded-lg p-2 hover:bg-sand" onClick={() => setEditing(row)} aria-label="Modifier"><Pencil className="size-4" /></button>
              {canDelete && (
                <button className="rounded-lg p-2 text-danger hover:bg-danger/10" onClick={() => confirm('Supprimer ?') && remove.mutate(row.id)} aria-label="Supprimer">
                  <Trash2 className="size-4" />
                </button>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? `Ajouter — ${title}` : `Modifier — ${title}`} className="max-w-2xl">
        {editing && (
          <AutoForm
            fields={fields}
            initial={editing === 'new' ? defaults : editing}
            loading={save.isPending}
            onSubmit={(v) => save.mutate({ id: editing === 'new' ? undefined : editing.id, body: toBody(v) }, { onSuccess: () => setEditing(null) })}
          />
        )}
      </Modal>
    </section>
  )
}
