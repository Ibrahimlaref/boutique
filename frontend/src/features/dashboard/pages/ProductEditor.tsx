import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { apiErrorMessage, http } from '@/api/client'
import type { AdminCategory, AdminColor, AdminImage, AdminProduct, AdminSize } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field'
import { PageSpinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'

import { dash, useAll } from '../api'
import { PageHeader, Panel, Tabs, Toggle } from '../ui'

type Cell = { id?: number; stock: number; price_override: number | null; sku?: string }
const key = (c: number | null, s: number | null) => `${c ?? 0}:${s ?? 0}`

const EMPTY = {
  name_fr: '', name_ar: '', description_fr: '', description_ar: '', material_fr: '', material_ar: '',
  reference: '', category: 0, price: 0, compare_at_price: null as number | null,
  is_active: true, is_featured: false, is_new: true,
}
type Base = typeof EMPTY

export function ProductEditorPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: product, isLoading } = useQuery({ queryKey: ['dash', 'products', id], queryFn: () => dash.get<AdminProduct>('products', id!), enabled: !isNew })
  const { data: categories } = useAll<AdminCategory>('categories')
  const { data: colors } = useAll<AdminColor>('colors')
  const { data: sizes } = useAll<AdminSize>('sizes')

  const [lang, setLang] = useState<'fr' | 'ar'>('fr')
  const [base, setBase] = useState<Base>(EMPTY)
  const [selColors, setSelColors] = useState<number[]>([])
  const [selSizes, setSelSizes] = useState<number[]>([])
  const [cells, setCells] = useState<Record<string, Cell>>({})

  useEffect(() => {
    if (!product) return
    setBase({
      name_fr: product.name_fr ?? '', name_ar: product.name_ar ?? '', description_fr: product.description_fr ?? '', description_ar: product.description_ar ?? '',
      material_fr: product.material_fr ?? '', material_ar: product.material_ar ?? '', reference: product.reference ?? '', category: product.category,
      price: product.price, compare_at_price: product.compare_at_price, is_active: product.is_active, is_featured: product.is_featured, is_new: product.is_new,
    })
    const active = product.variants.filter((v) => v.is_active)
    setSelColors([...new Set(active.map((v) => v.color).filter((x): x is number => x != null))])
    setSelSizes([...new Set(active.map((v) => v.size).filter((x): x is number => x != null))])
    setCells(Object.fromEntries(product.variants.map((v) => [key(v.color, v.size), { id: v.id, stock: v.stock, price_override: v.price_override, sku: v.sku }])))
  }, [product])

  useEffect(() => {
    if (isNew && categories?.length && !base.category) setBase((b) => ({ ...b, category: categories[0].id }))
  }, [isNew, categories, base.category])

  const rows = selColors.length ? selColors : [null]
  const cols = useMemo(() => {
    const ordered = (sizes ?? []).filter((s) => selSizes.includes(s.id)).map((s) => s.id)
    return ordered.length ? ordered : [null]
  }, [sizes, selSizes])

  const variantsPayload = () =>
    rows.flatMap((c) =>
      cols.map((s) => {
        const cell = cells[key(c, s)] ?? { stock: 0, price_override: null }
        return { id: cell.id, color: c, size: s, stock: Number(cell.stock) || 0, price_override: cell.price_override || null, sku: cell.sku ?? '', is_active: true }
      }),
    )

  const save = useMutation({
    mutationFn: () => {
      const body = { ...base, compare_at_price: base.compare_at_price || null, variants: variantsPayload() }
      return isNew ? dash.create<AdminProduct>('products', body) : dash.update<AdminProduct>('products', id!, body)
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['dash', 'products'] })
      qc.setQueryData(['dash', 'products', String(p.id)], p)
      toast.success('Produit enregistré')
      if (isNew) navigate(`/dashboard/produits/${p.id}`, { replace: true })
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: () => dash.remove('products', id!),
    onSuccess: (res: unknown) => {
      const detail = (res as { detail?: string } | undefined)?.detail
      toast.success(detail ?? 'Produit supprimé')
      qc.invalidateQueries({ queryKey: ['dash', 'products'] })
      navigate('/dashboard/produits')
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })

  if (!isNew && isLoading) return <PageSpinner />
  const set = <K extends keyof Base>(k: K, v: Base[K]) => setBase((b) => ({ ...b, [k]: v }))
  const toggleIn = (list: number[], v: number) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const setCell = (c: number | null, s: number | null, patch: Partial<Cell>) =>
    setCells((all) => ({ ...all, [key(c, s)]: { ...(all[key(c, s)] ?? { stock: 0, price_override: null }), ...patch } }))
  const totalStock = rows.reduce<number>((n, c) => n + cols.reduce<number>((m, s) => m + (Number(cells[key(c, s)]?.stock) || 0), 0), 0)

  return (
    <div className="space-y-6">
      <Link to="/dashboard/produits" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Produits
      </Link>
      <PageHeader
        title={isNew ? 'Nouveau produit' : base.name_fr || 'Produit'}
        actions={
          <>
            {product && (
              <a href={`/produit/${product.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold hover:border-ink">
                <ExternalLink className="size-4" /> Voir
              </a>
            )}
            {!isNew && (
              <Button variant="outline" onClick={() => confirm('Supprimer ce produit ?') && remove.mutate()} icon={<Trash2 className="size-4" />}>
                Supprimer
              </Button>
            )}
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!base.name_fr || !base.price || !base.category}>
              Enregistrer
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Informations" action={<div className="w-40"><Tabs value={lang} onChange={setLang} items={[{ value: 'fr', label: 'Français' }, { value: 'ar', label: 'العربية' }]} /></div>}>
            <div className="space-y-4" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              <TextInput label="Nom" value={base[`name_${lang}`]} onChange={(e) => set(`name_${lang}`, e.target.value)} required={lang === 'fr'} />
              <TextArea label="Description" rows={4} value={base[`description_${lang}`]} onChange={(e) => set(`description_${lang}`, e.target.value)} />
              <TextInput label="Matière" value={base[`material_${lang}`]} onChange={(e) => set(`material_${lang}`, e.target.value)} />
            </div>
          </Panel>

          <Panel title={`Variantes & stock (total ${totalStock})`}>
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium text-ink-soft">Couleurs</p>
                <div className="flex flex-wrap gap-2">
                  {colors?.map((c) => (
                    <button key={c.id} type="button" onClick={() => setSelColors(toggleIn(selColors, c.id))} className={cn('flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium', selColors.includes(c.id) ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink')}>
                      <span className="size-3.5 rounded-full border border-black/10" style={{ background: c.hex }} /> {c.name_fr}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-ink-soft">Pointures (laisser vide pour un sac)</p>
                <div className="flex flex-wrap gap-2">
                  {sizes?.map((s) => (
                    <button key={s.id} type="button" onClick={() => setSelSizes(toggleIn(selSizes, s.id))} className={cn('h-9 min-w-11 rounded-lg border px-2 text-sm font-semibold', selSizes.includes(s.id) ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink')}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="text-sm">
                  <thead>
                    <tr>
                      <th className="p-2 text-start text-xs font-medium text-muted">Stock</th>
                      {cols.map((s) => (
                        <th key={s ?? 'none'} className="p-2 text-center text-xs font-semibold">{s ? sizes?.find((x) => x.id === s)?.label : 'Unique'}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c) => {
                      const color = colors?.find((x) => x.id === c)
                      return (
                        <tr key={c ?? 'none'}>
                          <td className="p-2 whitespace-nowrap">
                            {color ? (
                              <span className="flex items-center gap-2 text-xs font-medium">
                                <span className="size-3.5 rounded-full border border-black/10" style={{ background: color.hex }} /> {color.name_fr}
                              </span>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </td>
                          {cols.map((s) => {
                            const cell = cells[key(c, s)]
                            return (
                              <td key={s ?? 'none'} className="p-1">
                                <input
                                  type="number"
                                  min={0}
                                  className={cn('input h-9 w-16 px-2 text-center text-sm tabular-nums', (cell?.stock ?? 0) === 0 && 'text-muted')}
                                  value={cell?.stock ?? 0}
                                  onChange={(e) => setCell(c, s, { stock: Math.max(0, Number(e.target.value)) })}
                                  aria-label={`Stock ${color?.name_fr ?? ''} ${s ? sizes?.find((x) => x.id === s)?.label : ''}`}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted">Les SKU sont générés automatiquement (référence-couleur-pointure). Une combinaison retirée est désactivée, pas supprimée (historique des commandes).</p>
            </div>
          </Panel>

          {!isNew && product && <ImagesPanel product={product} colors={colors ?? []} />}
          {isNew && <p className="text-sm text-muted">Enregistrez le produit pour ajouter des photos.</p>}
        </div>

        <div className="space-y-6">
          <Panel title="Prix & organisation">
            <div className="space-y-4">
              <TextInput label="Prix (DA)" type="number" min={0} value={base.price || ''} onChange={(e) => set('price', Number(e.target.value))} />
              <TextInput label="Ancien prix (DA)" hint="Affiché barré si supérieur au prix" type="number" min={0} value={base.compare_at_price ?? ''} onChange={(e) => set('compare_at_price', e.target.value ? Number(e.target.value) : null)} />
              <TextInput label="Référence modèle" value={base.reference} onChange={(e) => set('reference', e.target.value)} placeholder="BT-149" />
              <SelectInput label="Catégorie" value={base.category} onChange={(e) => set('category', Number(e.target.value))}>
                {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
              </SelectInput>
            </div>
          </Panel>
          <Panel title="Visibilité">
            <div className="space-y-4 text-sm">
              {([['is_active', 'En ligne'], ['is_featured', 'Mis en avant'], ['is_new', 'Badge « Nouveau »']] as const).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between">
                  {label}
                  <Toggle checked={base[k]} onChange={(v) => set(k, v)} label={label} />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function ImagesPanel({ product, colors }: { product: AdminProduct; colors: AdminColor[] }) {
  const qc = useQueryClient()
  const [color, setColor] = useState<string>('')
  const refresh = () => qc.invalidateQueries({ queryKey: ['dash', 'products', String(product.id)] })
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const f of files) {
        const fd = new FormData()
        fd.append('image', f)
        fd.append('alt_fr', product.name_fr ?? '')
        if (color) fd.append('color', color)
        await http.post(`/dashboard/products/${product.id}/images/`, fd)
      }
    },
    onSuccess: () => { refresh(); toast.success('Photos ajoutées') },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  const del = useMutation({ mutationFn: (img: AdminImage) => dash.remove('product-images', img.id), onSuccess: refresh })
  const move = useMutation({
    mutationFn: async ({ img, dir }: { img: AdminImage; dir: -1 | 1 }) => {
      const list = [...product.images].sort((a, b) => a.order - b.order)
      const i = list.findIndex((x) => x.id === img.id)
      const j = i + dir
      if (j < 0 || j >= list.length) return
      await Promise.all([dash.update('product-images', list[i].id, { order: j }), dash.update('product-images', list[j].id, { order: i })])
    },
    onSuccess: refresh,
  })

  return (
    <Panel
      title={`Photos (${product.images.length})`}
      action={
        <div className="flex items-center gap-2">
          <select className="input h-9 w-auto text-xs" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Couleur des photos">
            <option value="">Toutes couleurs</option>
            {colors.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
          </select>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-ink px-3 text-xs font-semibold text-bg">
            <Upload className="size-3.5" /> {upload.isPending ? 'Envoi…' : 'Ajouter'}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => e.target.files && upload.mutate([...e.target.files])} />
          </label>
        </div>
      }
    >
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {[...product.images].sort((a, b) => a.order - b.order).map((img, i) => (
          <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-sand">
            <img src={img.image ?? ''} alt="" className="size-full object-cover" />
            {i === 0 && <span className="absolute start-1.5 top-1.5 rounded bg-ink px-1.5 text-[10px] font-bold text-bg">Principale</span>}
            {img.color && <span className="absolute bottom-1.5 start-1.5 size-4 rounded-full border-2 border-white" style={{ background: colors.find((c) => c.id === img.color)?.hex }} />}
            <div className="absolute inset-x-1.5 bottom-1.5 hidden justify-end gap-1 group-hover:flex">
              <button className="rounded bg-white/90 px-1.5 text-xs text-black" onClick={() => move.mutate({ img, dir: -1 })} aria-label="Avant">←</button>
              <button className="rounded bg-white/90 px-1.5 text-xs text-black" onClick={() => move.mutate({ img, dir: 1 })} aria-label="Après">→</button>
              <button className="rounded bg-white/90 px-1.5 text-xs text-red-600" onClick={() => del.mutate(img)} aria-label="Supprimer">✕</button>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
