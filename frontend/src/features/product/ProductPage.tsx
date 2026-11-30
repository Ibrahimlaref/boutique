import { useQueries } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Heart, MessageCircle, Share2, ShoppingBag, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'

import { api } from '@/api/endpoints'
import type { ProductDetail } from '@/api/types'
import { TrustBar } from '@/components/layout/TrustBar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Badge, Breadcrumbs, EmptyState, Price, QuantityStepper, SectionHeading, Skeleton, Stars } from '@/components/ui/misc'
import { useNeighbors, useProduct, useRelated } from '@/features/catalog/api'
import { ProductCard, ProductGrid } from '@/features/catalog/ProductCard'
import { OrderForm } from '@/features/checkout/OrderForm'
import { useLangKey, useSite } from '@/features/content/api'
import { Reviews } from '@/features/reviews/Reviews'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { cn } from '@/lib/cn'
import { formatPrice } from '@/lib/format'
import { usePageMeta, whatsappLink } from '@/lib/hooks'
import { MAX_QTY, useCart } from '@/stores/cart'
import { usePrefs, useUi } from '@/stores/ui'

import { Gallery } from './Gallery'
import { ShippingEstimator } from './ShippingEstimator'
import { SizeGuideButton } from './SizeGuide'
import { defaultColor, findVariant, imagesForColor, stockFor } from './variants'

function useProductJsonLd(p: ProductDetail | undefined) {
  useEffect(() => {
    if (!p) return
    const el = document.createElement('script')
    el.type = 'application/ld+json'
    el.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      sku: p.reference,
      image: p.images.map((i) => new URL(i.image ?? '', location.origin).href),
      description: p.description,
      category: p.category.name,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'DZD',
        price: p.price,
        availability: p.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
      ...(p.rating_count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating_avg, reviewCount: p.rating_count } } : {}),
    })
    document.head.appendChild(el)
    return () => el.remove()
  }, [p])
}

function RecentlyViewed({ exclude }: { exclude: string }) {
  const { t } = useTranslation()
  const lang = useLangKey()
  const slugs = usePrefs((s) => s.recentlyViewed).filter((s) => s !== exclude).slice(0, 4)
  const results = useQueries({
    queries: slugs.map((slug) => ({ queryKey: ['product', slug, lang], queryFn: () => api.product(slug), staleTime: 5 * 60_000, retry: false })),
  })
  const products = results.map((r) => r.data).filter((p): p is ProductDetail => !!p)
  if (!products.length) return null
  return (
    <section className="container-page mt-20">
      <SectionHeading title={t('product.recentlyViewed')} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

const TABS = ['description', 'details', 'delivery', 'reviews'] as const

export function ProductPage() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const { data: product, isLoading, isError } = useProduct(slug)
  const { data: related, isLoading: relatedLoading } = useRelated(slug)
  const { data: neighbors } = useNeighbors(slug)
  const { data: site } = useSite()
  const addToCart = useCart((s) => s.add)
  const openPanel = useUi((s) => s.open)
  const pushRecent = usePrefs((s) => s.pushRecent)
  const { has, toggle } = useWishlist()

  const [colorId, setColorId] = useState<number | null>(null)
  const [sizeId, setSizeId] = useState<number | null>(null)
  const [qty, setQty] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const [tab, setTab] = useState<(typeof TABS)[number]>('description')
  const pickerRef = useRef<HTMLDivElement>(null)
  const expressRef = useRef<HTMLDivElement>(null)

  usePageMeta(product?.name, product?.description)
  useProductJsonLd(product)

  useEffect(() => {
    if (!product) return
    setColorId(defaultColor(product))
    setSizeId(null)
    setQty(1)
    setSizeError(false)
    pushRecent(product.slug)
  }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const variant = product ? findVariant(product, colorId, sizeId) : undefined
  const images = useMemo(() => (product ? imagesForColor(product, colorId) : []), [product, colorId])
  const maxQty = Math.min(variant?.stock ?? MAX_QTY, MAX_QTY)
  const needsSize = !!product?.size_options.length
  const unitPrice = variant?.price ?? product?.price ?? 0
  const expressItems = useMemo(() => (variant ? [{ variantId: variant.id, quantity: qty }] : []), [variant, qty])

  useEffect(() => {
    if (qty > maxQty) setQty(Math.max(1, maxQty))
  }, [maxQty, qty])

  if (isLoading) {
    return (
      <div className="container-page grid gap-10 pt-8 md:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }
  if (isError || !product) {
    return (
      <div className="container-page">
        <EmptyState title={t('notFound.title')}>
          <ButtonLink to="/boutique">{t('cart.emptyCta')}</ButtonLink>
        </EmptyState>
      </div>
    )
  }

  const requireVariant = (): boolean => {
    if (variant && variant.stock > 0) return true
    setSizeError(true)
    pickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    toast.error(needsSize && !sizeId ? t('product.chooseSize') : t('product.outOfStock'))
    return false
  }

  const handleAdd = () => {
    if (!requireVariant() || !variant) return
    const color = product.color_options.find((c) => c.id === variant.color)
    const size = product.size_options.find((s) => s.id === variant.size)
    addToCart({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: images[0]?.image ?? product.image ?? null,
      colorName: color?.name,
      sizeLabel: size?.label,
      unitPrice: variant.price,
      quantity: qty,
      maxStock: variant.stock,
    })
    toast.success(t('product.added'), { action: { label: t('product.viewCart'), onClick: () => openPanel('cart') } })
    openPanel('cart')
  }

  const scrollToExpress = () => {
    if (!requireVariant()) return
    expressRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const share = async () => {
    const url = location.href
    try {
      if (navigator.share) await navigator.share({ title: product.name, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Lien copié')
      }
    } catch {
      /* dismissed */
    }
  }

  const selectedStock = variant ? variant.stock : stockFor(product, colorId, sizeId)
  const liked = has(product.id)
  const waText = t('product.whatsappMessage', { name: `${product.name}${variant ? ` (${variant.sku})` : ''}`, url: location.href })

  return (
    <div className="animate-fade-up pb-28 md:pb-0">
      <div className="container-page flex items-center justify-between gap-4 pt-6">
        <Breadcrumbs
          items={[
            { label: t('common.home'), to: '/' },
            { label: product.category.name, to: `/boutique?category=${product.category.slug}` },
            { label: product.name },
          ]}
        />
        <div className="hidden items-center gap-1 md:flex">
          {neighbors?.previous && (
            <Link to={`/produit/${neighbors.previous.slug}`} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-sand" title={neighbors.previous.name}>
              <ChevronLeft className="size-4 rtl:rotate-180" /> {t('product.previous')}
            </Link>
          )}
          {neighbors?.next && (
            <Link to={`/produit/${neighbors.next.slug}`} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-sand" title={neighbors.next.name}>
              {t('product.next')} <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
          )}
        </div>
      </div>

      <div className="container-page mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Gallery images={images} name={product.name} />
        </div>

        <div className="space-y-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/boutique?category=${product.category.slug}`} className="eyebrow hover:text-ink">
                {product.category.name}
              </Link>
              {product.is_new && <Badge tone="dark">{t('product.new')}</Badge>}
              {product.is_on_sale && <Badge tone="accent">{t('product.save', { percent: product.discount_percent })}</Badge>}
            </div>
            <h1 className="font-display text-3xl leading-tight md:text-[2.6rem]">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Price value={unitPrice} compareAt={product.compare_at_price} size="lg" />
              {!!product.rating_count && (
                <button onClick={() => { setTab('reviews'); document.getElementById('tabs')?.scrollIntoView({ behavior: 'smooth' }) }} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink">
                  <Stars value={product.rating_avg ?? 0} /> ({product.rating_count})
                </button>
              )}
            </div>
            <p className="text-xs text-muted">
              {t('product.reference')} {product.reference}
              {variant && ` · ${t('product.sku')} ${variant.sku}`}
            </p>
          </div>

          <div ref={pickerRef} className={cn('space-y-6 rounded-2xl transition', sizeError && !variant && 'ring-2 ring-danger/50 ring-offset-8 ring-offset-bg')}>
            {product.color_options.length > 0 && (
              <div>
                <p className="mb-3 text-sm">
                  <span className="font-semibold">{t('product.selectColor')} :</span>{' '}
                  <span className="text-ink-soft">{product.color_options.find((c) => c.id === colorId)?.name}</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.color_options.map((c) => {
                    const out = stockFor(product, c.id, null) === 0
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setColorId(c.id)
                          if (sizeId && stockFor(product, c.id, sizeId) === 0) setSizeId(null)
                        }}
                        aria-pressed={colorId === c.id}
                        aria-label={c.name}
                        title={c.name}
                        className={cn(
                          'relative size-11 rounded-full border border-black/10 ring-offset-[3px] ring-offset-bg transition',
                          colorId === c.id ? 'ring-2 ring-ink' : 'hover:scale-105',
                          out && 'opacity-40 after:absolute after:inset-0 after:m-auto after:h-px after:w-full after:rotate-45 after:bg-ink',
                        )}
                        style={{ background: c.hex }}
                      />
                    )
                  })}
                </div>
              </div>
            )}

            {needsSize && (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold">{t('product.selectSize')}</p>
                  <SizeGuideButton />
                </div>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                  {product.size_options.map((s) => {
                    const stock = stockFor(product, colorId, s.id)
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={stock === 0}
                        onClick={() => {
                          setSizeId(s.id)
                          setSizeError(false)
                        }}
                        aria-pressed={sizeId === s.id}
                        className={cn(
                          'relative h-12 rounded-xl border text-sm font-semibold transition',
                          sizeId === s.id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface hover:border-ink',
                          stock === 0 && 'cursor-not-allowed text-muted line-through opacity-50 hover:border-line',
                        )}
                      >
                        {s.label}
                        {stock > 0 && stock <= 2 && <span className="absolute -top-1 end-1 size-2 rounded-full bg-warning" aria-hidden />}
                      </button>
                    )
                  })}
                </div>
                {sizeError && !sizeId && <p className="mt-2 text-xs font-semibold text-danger">{t('product.chooseSize')}</p>}
              </div>
            )}

            <p className="flex items-center gap-2 text-sm font-medium">
              <span className={cn('size-2 rounded-full', selectedStock === 0 ? 'bg-danger' : selectedStock <= 2 ? 'bg-warning' : 'bg-success')} />
              {selectedStock === 0 ? t('product.outOfStock') : variant && variant.stock <= 2 ? t('product.lowStock', { count: variant.stock }) : t('product.inStock')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, maxQty)} label={t('product.quantity')} />
            <Button variant="accent" size="lg" className="flex-1" onClick={scrollToExpress} icon={<Zap className="size-4" />} disabled={!product.in_stock}>
              {t('product.orderNow')}
            </Button>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="lg" className="flex-1" onClick={handleAdd} icon={<ShoppingBag className="size-4" />} disabled={!product.in_stock}>
              {t('product.addToCart')}
            </Button>
            <Button variant="outline" size="lg" className="w-13 px-0!" onClick={() => toggle(product.id)} aria-pressed={liked} aria-label={t('common.wishlist')}>
              <Heart className={cn('size-5', liked && 'fill-accent text-accent')} />
            </Button>
            <Button variant="outline" size="lg" className="w-13 px-0!" onClick={share} aria-label="Share">
              <Share2 className="size-5" />
            </Button>
          </div>

          <ShippingEstimator subtotal={unitPrice * qty} />

          {site?.settings.whatsapp_number && (
            <a href={whatsappLink(site.settings.whatsapp_number, waText)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366]/10 p-3.5 text-sm font-semibold text-[#128C7E] transition hover:bg-[#25D366]/20 dark:text-[#4ade80]">
              <MessageCircle className="size-5" /> {t('product.askWhatsapp')}
            </a>
          )}

          <TrustBar compact />

          {product.in_stock && (
            <div ref={expressRef} id="commander" className="scroll-mt-24 rounded-3xl border-2 border-ink/80 bg-surface p-5 md:p-7">
              <h2 className="font-display text-2xl">{t('product.expressTitle')}</h2>
              <p className="mt-1 mb-5 text-sm text-muted">{t('product.expressSubtitle')}</p>
              {variant && (
                <div className="mb-5 flex items-center gap-3 rounded-2xl bg-sand/60 p-3 text-sm">
                  <img src={images[0]?.image ?? ''} alt="" className="size-14 rounded-xl object-cover" />
                  <div className="flex-1">
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-xs text-muted">
                      {[product.color_options.find((c) => c.id === variant.color)?.name, product.size_options.find((s) => s.id === variant.size)?.label].filter(Boolean).join(' · ')} · ×{qty}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums">{formatPrice(variant.price * qty)}</span>
                </div>
              )}
              <OrderForm mode="express" items={expressItems} beforeSubmit={requireVariant} />
            </div>
          )}
        </div>
      </div>

      <section id="tabs" className="container-page mt-20 scroll-mt-24">
        <div className="scrollbar-none flex gap-8 overflow-x-auto border-b border-line" role="tablist">
          {TABS.map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn('-mb-px shrink-0 border-b-2 pb-4 text-sm font-semibold transition', tab === k ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink')}
            >
              {k === 'description' ? t('product.description') : k === 'details' ? t('product.details') : k === 'delivery' ? t('product.deliveryReturns') : `${t('product.reviews')} (${product.rating_count})`}
            </button>
          ))}
        </div>
        <div className="py-10" role="tabpanel">
          {tab === 'description' && <p className="max-w-3xl text-lg leading-relaxed text-ink-soft">{product.description}</p>}
          {tab === 'details' && (
            <dl className="grid max-w-2xl grid-cols-[auto_1fr] gap-x-10 gap-y-4 text-sm">
              {[
                [t('product.reference'), product.reference],
                [t('product.material'), product.material],
                [t('product.colors'), product.color_options.map((c) => c.name).join(', ')],
                [t('product.sizes'), product.size_options.map((s) => s.label).join(' · ')],
                [t('shop.category'), product.category.name],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
            </dl>
          )}
          {tab === 'delivery' && (
            <div className="grid max-w-4xl gap-8 md:grid-cols-2">
              <ShippingEstimator subtotal={unitPrice * qty} />
              <p className="whitespace-pre-line leading-relaxed text-ink-soft">{site?.settings.exchange_policy}</p>
            </div>
          )}
          {tab === 'reviews' && <Reviews slug={product.slug} />}
        </div>
      </section>

      <section className="container-page mt-10">
        <SectionHeading title={t('product.related')} />
        <ProductGrid products={related?.slice(0, 4)} loading={relatedLoading} skeletons={4} />
      </section>

      <RecentlyViewed exclude={product.slug} />

      {/* sticky mobile buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 p-3 backdrop-blur-lg md:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="flex items-center gap-2">
          <div className="me-1 min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{product.name}</p>
            <p className="font-bold tabular-nums">{formatPrice(unitPrice)}</p>
          </div>
          <Button variant="outline" size="md" className="w-11 px-0!" onClick={handleAdd} aria-label={t('product.addToCart')} disabled={!product.in_stock}>
            <ShoppingBag className="size-5" />
          </Button>
          <Button variant="accent" size="md" onClick={scrollToExpress} disabled={!product.in_stock}>
            {t('product.orderNow')}
          </Button>
        </div>
      </div>
    </div>
  )
}
