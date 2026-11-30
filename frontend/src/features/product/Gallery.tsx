import useEmblaCarousel from 'embla-carousel-react'
import { Expand } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { ProductImage } from '@/api/types'
import { Modal } from '@/components/ui/Drawer'
import { cn } from '@/lib/cn'

export function Gallery({ images, name }: { images: ProductImage[]; name: string }) {
  const { t, i18n } = useTranslation()
  const rtl = i18n.dir() === 'rtl'
  const [ref, embla] = useEmblaCarousel({ direction: rtl ? 'rtl' : 'ltr' })
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [lightbox, setLightbox] = useState(false)

  useEffect(() => {
    if (!embla) return
    const onSelect = () => setIndex(embla.selectedScrollSnap())
    embla.on('select', onSelect)
    return () => {
      embla.off('select', onSelect)
    }
  }, [embla])

  // images change when the colour changes: go back to the first one
  useEffect(() => {
    embla?.reInit({ direction: rtl ? 'rtl' : 'ltr' })
    embla?.scrollTo(0, true)
    setIndex(0)
  }, [embla, images, rtl])

  if (!images.length) return <div className="aspect-square rounded-3xl bg-sand" />

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row md:gap-4">
      <div className="scrollbar-none flex gap-2 overflow-x-auto md:max-h-[640px] md:w-20 md:flex-col md:overflow-y-auto">
        {images.map((img, i) => (
          <button
            key={img.id}
            onClick={() => embla?.scrollTo(i)}
            aria-label={`${i + 1}`}
            aria-current={i === index}
            className={cn('aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-sand transition md:w-full', i === index ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100')}
          >
            <img src={img.image ?? ''} alt="" className="size-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>

      <div className="relative flex-1 overflow-hidden rounded-3xl bg-sand" ref={ref}>
        <div className="flex">
          {images.map((img, i) => (
            <div
              key={img.id}
              className="relative aspect-square min-w-0 flex-[0_0_100%] cursor-zoom-in overflow-hidden"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
              }}
              onMouseLeave={() => setZoom(null)}
              onClick={() => setLightbox(true)}
            >
              <img
                src={img.image ?? ''}
                alt={img.alt || name}
                loading={i === 0 ? 'eager' : 'lazy'}
                className="size-full object-cover transition-transform duration-200 ease-out"
                style={zoom && i === index ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </div>
          ))}
        </div>
        <button onClick={() => setLightbox(true)} className="absolute end-4 bottom-4 grid size-11 place-items-center rounded-full bg-surface/90 shadow-soft backdrop-blur" aria-label={t('product.zoom')}>
          <Expand className="size-4" />
        </button>
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden">
          {images.map((img, i) => (
            <span key={img.id} className={cn('h-1.5 rounded-full bg-ink transition-all', i === index ? 'w-5' : 'w-1.5 opacity-30')} />
          ))}
        </div>
      </div>

      <Modal open={lightbox} onClose={() => setLightbox(false)} className="max-w-4xl! p-3!">
        <img src={images[index]?.image ?? ''} alt={images[index]?.alt || name} className="w-full rounded-2xl" />
        <div className="mt-3 flex justify-center gap-2">
          {images.map((img, i) => (
            <button key={img.id} onClick={() => embla?.scrollTo(i)} className={cn('size-14 overflow-hidden rounded-lg border-2', i === index ? 'border-ink' : 'border-transparent')}>
              <img src={img.image ?? ''} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
