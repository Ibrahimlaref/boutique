import { SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Breadcrumbs, EmptyState, Pagination } from '@/components/ui/misc'
import { useCategories } from '@/features/content/api'
import { cn } from '@/lib/cn'
import { usePageMeta } from '@/lib/hooks'

import { useColors, useProducts, useSizes } from './api'
import { ProductGrid } from './ProductCard'

const PAGE_SIZE = 12
const SORTS = [
  { value: '-created_at', key: 'shop.newest' },
  { value: '-sales_count', key: 'shop.popular' },
  { value: 'price', key: 'shop.priceAsc' },
  { value: '-price', key: 'shop.priceDesc' },
  { value: '-rating_avg', key: 'shop.rating' },
]
const FILTER_KEYS = ['category', 'size', 'color', 'min_price', 'max_price', 'on_sale', 'in_stock', 'is_new', 'search'] as const

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-6 first:pt-0">
      <legend className="mb-4 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  )
}

function Filters({ params, setParam, toggleInList }: { params: URLSearchParams; setParam: (k: string, v: string | null) => void; toggleInList: (k: string, v: string) => void }) {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const { data: sizes } = useSizes()
  const { data: colors } = useColors()
  const selCats = listParam(params, 'category')
  const selSizes = listParam(params, 'size')
  const selColors = listParam(params, 'color')
  const [min, setMin] = useState(params.get('min_price') ?? '')
  const [max, setMax] = useState(params.get('max_price') ?? '')

  return (
    <div>
      <Group title={t('shop.category')}>
        <ul className="space-y-1">
          {categories?.map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-sand">
                <span className="flex items-center gap-3">
                  <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={selCats.includes(c.slug)} onChange={() => toggleInList('category', c.slug)} />
                  {c.name}
                </span>
                <span className="text-xs text-muted">{c.product_count}</span>
              </label>
            </li>
          ))}
        </ul>
      </Group>

      <Group title={t('shop.size')}>
        <div className="grid grid-cols-4 gap-2">
          {sizes?.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={selSizes.includes(s.label)}
              onClick={() => toggleInList('size', s.label)}
              className={cn('h-10 rounded-lg border text-sm font-semibold transition', selSizes.includes(s.label) ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink')}
            >
              {s.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title={t('shop.color')}>
        <div className="flex flex-wrap gap-2.5">
          {colors?.map((c) => {
            const on = selColors.includes(String(c.id))
            return (
              <button
                key={c.id}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={on}
                onClick={() => toggleInList('color', String(c.id))}
                className={cn('size-8 rounded-full border border-black/10 ring-offset-2 ring-offset-bg transition', on ? 'ring-2 ring-ink' : 'hover:scale-110')}
                style={{ background: c.hex }}
              />
            )
          })}
        </div>
      </Group>

      <Group title={t('shop.price')}>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setParam('min_price', min || null)
            setParam('max_price', max || null)
          }}
        >
          <input className="input h-10" inputMode="numeric" placeholder={t('shop.min')} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} aria-label={t('shop.min')} />
          <span className="text-muted">–</span>
          <input className="input h-10" inputMode="numeric" placeholder={t('shop.max')} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} aria-label={t('shop.max')} />
          <Button type="submit" size="sm" variant="outline" className="h-10">
            OK
          </Button>
        </form>
      </Group>

      <Group title={t('shop.filters')}>
        {(['on_sale', 'in_stock', 'is_new'] as const).map((k) => (
          <label key={k} className="flex cursor-pointer items-center justify-between py-1.5 text-sm">
            {k === 'on_sale' ? t('shop.onSale') : k === 'in_stock' ? t('shop.inStock') : t('product.new')}
            <input type="checkbox" role="switch" className="size-4 accent-[var(--accent)]" checked={params.get(k) === 'true'} onChange={(e) => setParam(k, e.target.checked ? 'true' : null)} />
          </label>
        ))}
      </Group>
    </div>
  )
}

export function ShopPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const { data: categories } = useCategories()
  const page = Number(params.get('page') ?? 1)
  const ordering = params.get('ordering') ?? '-created_at'

  const query = useMemo(() => {
    const q: Record<string, string | number> = { page, page_size: PAGE_SIZE, ordering }
    for (const k of FILTER_KEYS) {
      const v = params.get(k)
      if (v) q[k] = v
    }
    return q
  }, [params, page, ordering])

  const { data, isLoading, isFetching } = useProducts(query)

  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next, { preventScrollReset: k !== 'page' })
  }
  const toggleInList = (k: string, v: string) => {
    const list = listParam(params, k)
    setParam(k, (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(',') || null)
  }

  const selectedCats = listParam(params, 'category')
  const singleCat = selectedCats.length === 1 ? categories?.find((c) => c.slug === selectedCats[0]) : undefined
  const search = params.get('search')
  const title = search ? t('shop.searchFor', { q: search }) : singleCat?.name ?? t('shop.title')
  usePageMeta(title, singleCat?.description)

  const chips = FILTER_KEYS.flatMap((k): { k: string; v: string; label: string }[] => {
    const v = params.get(k)
    if (!v) return []
    if (k === 'category') return v.split(',').map((s) => ({ k, v: s, label: categories?.find((c) => c.slug === s)?.name ?? s }))
    if (k === 'size') return v.split(',').map((s) => ({ k, v: s, label: `${t('shop.size')} ${s}` }))
    if (k === 'color') return v.split(',').map((s) => ({ k, v: s, label: t('shop.color') }))
    if (k === 'on_sale') return [{ k, v, label: t('shop.onSale') }]
    if (k === 'in_stock') return [{ k, v, label: t('shop.inStock') }]
    if (k === 'is_new') return [{ k, v, label: t('product.new') }]
    if (k === 'search') return [{ k, v, label: `“${v}”` }]
    return [{ k, v, label: `${k === 'min_price' ? '≥' : '≤'} ${v} DA` }]
  })

  const removeChip = (k: string, v: string) => {
    if (['category', 'size', 'color'].includes(k)) toggleInList(k, v)
    else setParam(k, null)
  }

  return (
    <div className="container-page animate-fade-up pt-6 md:pt-10">
      <Breadcrumbs items={[{ label: t('common.home'), to: '/' }, { label: t('common.shop'), to: singleCat || search ? '/boutique' : undefined }, ...(singleCat ? [{ label: singleCat.name }] : [])]} />
      <div className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
          {data && <p className="mt-2 text-sm text-muted">{t('shop.count', { count: data.count })}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="lg:hidden" onClick={() => setDrawer(true)} icon={<SlidersHorizontal className="size-4" />}>
            {t('shop.filters')} {chips.length > 0 && `(${chips.length})`}
          </Button>
          <label className="sr-only" htmlFor="sort">
            {t('shop.sort')}
          </label>
          <select id="sort" className="input h-11 w-auto pe-8 text-sm font-medium" value={ordering} onChange={(e) => setParam('ordering', e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {t(s.key)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button key={c.k + c.v} onClick={() => removeChip(c.k, c.v)} className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1.5 text-xs font-semibold hover:bg-line">
              {c.label} <X className="size-3" />
            </button>
          ))}
          <button onClick={() => setParams(new URLSearchParams())} className="text-xs font-semibold text-muted underline underline-offset-4">
            {t('shop.reset')}
          </button>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <Filters key={params.toString()} params={params} setParam={setParam} toggleInList={toggleInList} />
          </div>
        </aside>
        <div className={cn('transition-opacity', isFetching && !isLoading && 'opacity-60')}>
          {data && data.count === 0 ? (
            <EmptyState icon={<SlidersHorizontal className="size-7" />} title={t('shop.empty')}>
              <Button variant="outline" onClick={() => setParams(new URLSearchParams())}>
                {t('shop.reset')}
              </Button>
            </EmptyState>
          ) : (
            <ProductGrid products={data?.results} loading={isLoading} className="lg:grid-cols-3" />
          )}
          {data && <Pagination page={page} count={data.count} pageSize={PAGE_SIZE} onChange={(p) => { setParam('page', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />}
        </div>
      </div>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        side="start"
        title={t('shop.filters')}
        footer={
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setParams(new URLSearchParams())}>
              {t('shop.reset')}
            </Button>
            <Button className="flex-1" onClick={() => setDrawer(false)}>
              {t('shop.showResults', { count: data?.count ?? 0 })}
            </Button>
          </div>
        }
      >
        <div className="p-5">
          <Filters key={params.toString()} params={params} setParam={setParam} toggleInList={toggleInList} />
        </div>
      </Drawer>
    </div>
  )
}

function listParam(params: URLSearchParams, key: string) {
  return (params.get(key) ?? '').split(',').filter(Boolean)
}
