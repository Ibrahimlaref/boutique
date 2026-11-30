import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import type { ProductList } from '@/api/types'
import { Badge, Price, Skeleton, Stars } from '@/components/ui/misc'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { cn } from '@/lib/cn'

export function ProductCard({ product, priority }: { product: ProductList; priority?: boolean }) {
  const { t } = useTranslation()
  const { has, toggle } = useWishlist()
  const liked = has(product.id)
  const to = `/produit/${product.slug}`

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        <Link to={to} aria-label={product.name} className="block size-full">
          {product.image && (
            <img
              src={product.image}
              alt={product.name}
              loading={priority ? 'eager' : 'lazy'}
              className={cn(
                'absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]',
                product.hover_image && 'group-hover:opacity-0',
              )}
            />
          )}
          {product.hover_image && (
            <img
              src={product.hover_image}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover opacity-0 transition duration-700 group-hover:scale-[1.04] group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {product.is_on_sale && <Badge tone="accent">{t('product.save', { percent: product.discount_percent })}</Badge>}
          {product.is_new && <Badge tone="dark">{t('product.new')}</Badge>}
          {!product.in_stock && <Badge>{t('product.soldOut')}</Badge>}
        </div>

        <button
          type="button"
          onClick={() => toggle(product.id)}
          aria-pressed={liked}
          aria-label={t('common.wishlist')}
          className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur transition hover:scale-110"
        >
          <Heart className={cn('size-4', liked && 'fill-accent text-accent')} />
        </button>

        {product.sizes.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 hidden translate-y-2 flex-wrap justify-center gap-1 rounded-xl bg-surface/90 p-2 opacity-0 backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:flex">
            {product.sizes.map((s) => (
              <span key={s} className="rounded-md px-1.5 text-xs font-semibold text-ink-soft">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-1 px-0.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{product.category.name}</p>
        <h3 className="line-clamp-1 font-medium">
          <Link to={to} className="hover:underline underline-offset-4">
            {product.name}
          </Link>
        </h3>
        <div className="flex items-center justify-between gap-2">
          <Price value={product.price} compareAt={product.compare_at_price} />
          {product.colors.length > 0 && (
            <div className="flex -space-x-1 rtl:space-x-reverse" aria-label={product.colors.map((c) => c.name).join(', ')}>
              {product.colors.slice(0, 4).map((c) => (
                <span key={c.id} title={c.name} className="size-3.5 rounded-full border-2 border-bg ring-1 ring-line" style={{ background: c.hex }} />
              ))}
            </div>
          )}
        </div>
        {!!product.rating_count && (
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Stars value={product.rating_avg ?? 0} size={12} /> ({product.rating_count})
          </div>
        )}
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[4/5] rounded-2xl" />
      <Skeleton className="mt-3 h-3 w-1/3" />
      <Skeleton className="mt-2 h-4 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/4" />
    </div>
  )
}

export function ProductGrid({ products, loading, skeletons = 8, className }: { products?: ProductList[]; loading?: boolean; skeletons?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 md:gap-x-6', className)}>
      {loading && !products
        ? Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />)
        : products?.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
    </div>
  )
}
