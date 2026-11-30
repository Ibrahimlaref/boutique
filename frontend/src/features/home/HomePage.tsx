import useEmblaCarousel from 'embla-carousel-react'
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Phone } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import type { SiteContent } from '@/api/types'
import { TrustBar } from '@/components/layout/TrustBar'
import { ButtonLink } from '@/components/ui/Button'
import { Accordion, SectionHeading, Skeleton, Stars } from '@/components/ui/misc'
import { useProducts } from '@/features/catalog/api'
import { ProductCard, ProductGrid } from '@/features/catalog/ProductCard'
import { useCategories, useSite } from '@/features/content/api'
import { cn } from '@/lib/cn'
import { usePageMeta } from '@/lib/hooks'

function useIsRtl() {
  const { i18n } = useTranslation()
  return i18n.dir() === 'rtl'
}

function HeroSlider({ slides }: { slides: SiteContent['slides'] }) {
  const rtl = useIsRtl()
  const [ref, embla] = useEmblaCarousel({ loop: true, direction: rtl ? 'rtl' : 'ltr' })
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!embla) return
    const onSelect = () => setIndex(embla.selectedScrollSnap())
    embla.on('select', onSelect)
    const id = setInterval(() => embla.scrollNext(), 6000)
    return () => {
      clearInterval(id)
      embla.off('select', onSelect)
    }
  }, [embla])

  useEffect(() => {
    embla?.reInit({ direction: rtl ? 'rtl' : 'ltr' })
  }, [embla, rtl])

  return (
    <section className="container-page pt-2 md:pt-4" aria-roledescription="carousel">
      <div className="relative overflow-hidden rounded-[2rem]" ref={ref}>
        <div className="flex">
          {slides.map((s, i) => (
            <div key={s.id} className="relative min-w-0 flex-[0_0_100%]" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`}>
              <div className="relative h-[68vh] max-h-[640px] min-h-[440px] w-full">
                <img src={s.image ?? ''} alt="" className="absolute inset-0 size-full object-cover object-[70%_center] rtl:-scale-x-100" fetchPriority={i === 0 ? 'high' : 'auto'} />
                <div className="absolute inset-0 bg-gradient-to-r from-[#f6efe6]/95 via-[#f6efe6]/60 to-transparent rtl:bg-gradient-to-l" />
                <div className="relative flex h-full max-w-xl flex-col justify-end gap-5 p-8 pb-16 text-[#2a1f1a] md:justify-center md:p-16">
                  <p className="eyebrow text-[#7a6e66]!">{String(i + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</p>
                  <h1 className="font-display text-4xl leading-[1.05] md:text-6xl">{s.title}</h1>
                  {s.subtitle && <p className="max-w-md text-base text-[#4a3d35] md:text-lg">{s.subtitle}</p>}
                  {s.cta_label && (
                    <div>
                      <ButtonLink to={s.cta_link} size="lg" className="bg-[#2a1f1a]! text-[#faf7f2]!">
                        {s.cta_label} <ArrowRight className="size-4 rtl:rotate-180" />
                      </ButtonLink>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute bottom-6 start-8 flex gap-2 md:start-16">
          {slides.map((s, i) => (
            <button
              key={s.id}
              onClick={() => embla?.scrollTo(i)}
              aria-label={`${i + 1}`}
              aria-current={i === index}
              className={cn('h-1.5 rounded-full bg-[#2a1f1a] transition-all', i === index ? 'w-8' : 'w-3 opacity-30')}
            />
          ))}
        </div>
        <div className="absolute end-6 bottom-6 hidden gap-2 md:flex">
          <button onClick={() => embla?.scrollPrev()} className="grid size-11 place-items-center rounded-full bg-white/80 text-[#2a1f1a] backdrop-blur hover:bg-white" aria-label="previous">
            <ChevronLeft className="size-5 rtl:rotate-180" />
          </button>
          <button onClick={() => embla?.scrollNext()} className="grid size-11 place-items-center rounded-full bg-white/80 text-[#2a1f1a] backdrop-blur hover:bg-white" aria-label="next">
            <ChevronRight className="size-5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </section>
  )
}

function CategoryShowcase() {
  const { t } = useTranslation()
  const { data: categories, isLoading } = useCategories()
  const featured = categories?.filter((c) => c.is_featured) ?? []
  const rest = categories?.filter((c) => !c.is_featured) ?? []

  return (
    <section className="container-page mt-20">
      <SectionHeading eyebrow={t('home.categoriesSub')} title={t('home.categoriesTitle')} />
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-3xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 lg:grid-cols-6">
            {featured.map((c, i) => (
              <Link
                key={c.id}
                to={`/boutique?category=${c.slug}`}
                className={cn('group relative overflow-hidden rounded-3xl bg-sand', i === 0 ? 'col-span-2 row-span-2 aspect-square md:aspect-auto' : 'aspect-[3/4]')}
              >
                {c.image && <img src={c.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between text-white">
                  <div>
                    <h3 className={cn('font-display', i === 0 ? 'text-3xl' : 'text-xl')}>{c.name}</h3>
                    <p className="text-xs opacity-80">{t('home.productsCount', { count: c.product_count })}</p>
                  </div>
                  <span className={cn('size-9 shrink-0 place-items-center rounded-full bg-white/90 text-[#2a1f1a] transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5', i === 0 ? 'grid' : 'hidden md:grid')}>
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="scrollbar-none -mx-4 mt-6 flex gap-3 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            {rest.map((c) => (
              <Link key={c.id} to={`/boutique?category=${c.slug}`} className="flex shrink-0 items-center gap-3 rounded-full border border-line bg-surface py-1.5 ps-1.5 pe-5 text-sm font-medium transition hover:border-ink">
                {c.image && <img src={c.image} alt="" loading="lazy" className="size-9 rounded-full object-cover" />}
                {c.name}
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function Trending() {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const tabs = (categories ?? []).filter((c) => c.product_count > 0).slice(0, 6)
  const [active, setActive] = useState<string>('')
  const current = active || tabs[0]?.slug
  const { data, isLoading } = useProducts({ category: current, ordering: '-sales_count', page_size: 8 }, { enabled: !!current })

  return (
    <section className="container-page mt-24">
      <SectionHeading
        eyebrow={t('home.trendingSub')}
        title={t('home.trendingTitle')}
        action={
          <Link to="/boutique" className="inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
            {t('home.allProducts')} <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        }
      />
      <div className="scrollbar-none -mx-4 mb-8 flex gap-2 overflow-x-auto px-4" role="tablist">
        {tabs.map((c) => (
          <button
            key={c.slug}
            role="tab"
            aria-selected={current === c.slug}
            onClick={() => setActive(c.slug)}
            className={cn('shrink-0 rounded-full px-5 py-2 text-sm font-medium transition', current === c.slug ? 'bg-ink text-bg' : 'bg-sand text-ink-soft hover:text-ink')}
          >
            {c.name}
          </button>
        ))}
      </div>
      <ProductGrid products={data?.results} loading={isLoading} />
    </section>
  )
}

function ProductRail({ title, eyebrow, params, link }: { title: string; eyebrow?: string; params: Record<string, string | number | boolean>; link: string }) {
  const { t } = useTranslation()
  const rtl = useIsRtl()
  const { data } = useProducts(params)
  const [ref, embla] = useEmblaCarousel({ align: 'start', dragFree: true, direction: rtl ? 'rtl' : 'ltr' })
  const scroll = useCallback((dir: 1 | -1) => (dir === 1 ? embla?.scrollNext() : embla?.scrollPrev()), [embla])
  if (!data?.results.length) return null
  return (
    <section className="container-page mt-24">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        action={
          <div className="flex items-center gap-2">
            <Link to={link} className="me-2 text-sm font-semibold underline-offset-4 hover:underline">
              {t('common.seeAll')}
            </Link>
            <button onClick={() => scroll(-1)} className="grid size-10 place-items-center rounded-full border border-line hover:border-ink" aria-label="previous">
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </button>
            <button onClick={() => scroll(1)} className="grid size-10 place-items-center rounded-full border border-line hover:border-ink" aria-label="next">
              <ChevronRight className="size-4 rtl:rotate-180" />
            </button>
          </div>
        }
      />
      <div ref={ref} className="overflow-hidden">
        <div className="-ms-4 flex md:-ms-6">
          {data.results.map((p) => (
            <div key={p.id} className="min-w-0 flex-[0_0_62%] ps-4 sm:flex-[0_0_40%] md:flex-[0_0_30%] md:ps-6 lg:flex-[0_0_23%]">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Testimonials({ items }: { items: SiteContent['testimonials'] }) {
  const { t } = useTranslation()
  if (!items.length) return null
  return (
    <section className="mt-24 bg-sand py-20">
      <div className="container-page">
        <SectionHeading title={t('home.testimonialsTitle')} className="justify-center text-center [&>div]:mx-auto" />
        <div className="grid gap-5 md:grid-cols-3">
          {items.map((r) => (
            <figure key={r.id} className="flex flex-col gap-4 rounded-3xl bg-surface p-7 shadow-soft">
              <Stars value={r.rating} size={16} />
              <blockquote className="flex-1 font-display text-lg leading-relaxed">“{r.text}”</blockquote>
              <figcaption className="flex items-center gap-3 text-sm">
                <span className="grid size-10 place-items-center rounded-full bg-accent/10 font-bold text-accent">{r.name[0]}</span>
                <span>
                  <span className="block font-semibold">{r.name}</span>
                  <span className="text-muted">{r.city}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function FaqAndStores({ faqs, stores }: { faqs: SiteContent['faqs']; stores: SiteContent['stores'] }) {
  const { t } = useTranslation()
  return (
    <section className="container-page mt-24 grid gap-16 lg:grid-cols-2">
      <div>
        <SectionHeading title={t('home.faqTitle')} />
        <Accordion items={faqs.map((f) => ({ id: f.id, title: f.question, content: f.answer }))} />
      </div>
      <div>
        <SectionHeading eyebrow={t('home.storesSub')} title={t('home.storesTitle')} />
        <div className="space-y-4">
          {stores.map((s) => (
            <div key={s.id} className="card flex flex-col gap-3 p-6">
              <h3 className="font-display text-xl">{s.name}</h3>
              <p className="flex items-center gap-2 text-sm text-ink-soft">
                <MapPin className="size-4 text-accent" /> {s.address}
              </p>
              {s.phone && (
                <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-sm text-ink-soft">
                  <Phone className="size-4 text-accent" /> <span dir="ltr">{s.phone}</span>
                </a>
              )}
              {s.hours && <p className="text-sm text-muted">{s.hours}</p>}
              {s.map_url && (
                <a href={s.map_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
                  {t('home.directions')} <ArrowRight className="size-3.5 rtl:rotate-180" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const { data, isLoading } = useSite()
  usePageMeta()

  return (
    <div className="animate-fade-up">
      {isLoading || !data ? (
        <div className="container-page pt-4">
          <Skeleton className="h-[68vh] max-h-[640px] min-h-[440px] rounded-[2rem]" />
        </div>
      ) : (
        data.slides.length > 0 && <HeroSlider slides={data.slides} />
      )}
      <div className="container-page mt-6">
        <TrustBar />
      </div>
      <CategoryShowcase />
      <Trending />
      <ProductRail title={t('home.newTitle')} params={{ is_new: true, page_size: 10 }} link="/boutique?is_new=true" />
      {data && <Testimonials items={data.testimonials} />}
      <ProductRail title={t('home.saleTitle')} params={{ on_sale: true, page_size: 10 }} link="/boutique?on_sale=true" />
      {data && <FaqAndStores faqs={data.faqs} stores={data.stores} />}
    </div>
  )
}
