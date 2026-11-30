import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, Star } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { apiErrorMessage } from '@/api/client'
import { api } from '@/api/endpoints'
import { Button } from '@/components/ui/Button'
import { TextArea, TextInput } from '@/components/ui/Field'
import { Stars } from '@/components/ui/misc'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { useAuth } from '@/stores/auth'

function ReviewForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const mutation = useMutation({
    mutationFn: () => api.addReview(slug, { rating, title, comment }),
    onSuccess: (res) => {
      toast.success(res.detail)
      qc.invalidateQueries({ queryKey: ['reviews', slug] })
      onDone()
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  })

  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (comment.trim()) mutation.mutate()
      }}
    >
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-soft">{t('reviews.rating')}</p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} aria-label={`${i}/5`} aria-pressed={rating === i}>
              <Star className={cn('size-7 text-gold transition', i <= (hover || rating) ? 'fill-current' : 'opacity-30')} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </div>
      <TextInput label={t('reviews.titleField')} optional={t('common.optional')} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      <TextArea label={t('reviews.comment')} value={comment} onChange={(e) => setComment(e.target.value)} required rows={3} />
      <Button type="submit" loading={mutation.isPending} disabled={!comment.trim()}>
        {t('reviews.submit')}
      </Button>
    </form>
  )
}

export function Reviews({ slug }: { slug: string }) {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const [writing, setWriting] = useState(false)
  const summary = useQuery({ queryKey: ['reviews', slug, 'summary'], queryFn: () => api.reviewSummary(slug) })
  const list = useInfiniteQuery({
    queryKey: ['reviews', slug, 'list'],
    queryFn: ({ pageParam }) => api.reviews(slug, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  })
  const reviews = list.data?.pages.flatMap((p) => p.results) ?? []
  const s = summary.data

  return (
    <div className="grid gap-10 md:grid-cols-[280px_1fr]">
      <div className="space-y-5">
        <div>
          <p className="font-display text-5xl">{s?.average ? s.average.toFixed(1) : '—'}</p>
          <Stars value={s?.average ?? 0} size={18} className="mt-2" />
          <p className="mt-1 text-sm text-muted">{t('reviews.basedOn', { count: s?.count ?? 0 })}</p>
        </div>
        <div className="space-y-1.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = s?.distribution[String(n)] ?? 0
            const pct = s?.count ? (c / s.count) * 100 : 0
            return (
              <div key={n} className="flex items-center gap-2 text-xs">
                <span className="w-3 tabular-nums">{n}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-6 text-end text-muted tabular-nums">{c}</span>
              </div>
            )
          })}
        </div>
        {user ? (
          !writing && (
            <Button variant="outline" className="w-full" onClick={() => setWriting(true)}>
              {t('reviews.write')}
            </Button>
          )
        ) : (
          <Link to="/connexion" className="block text-sm font-semibold underline underline-offset-4">
            {t('reviews.loginToReview')}
          </Link>
        )}
      </div>

      <div className="space-y-6">
        {writing && <ReviewForm slug={slug} onDone={() => setWriting(false)} />}
        {reviews.length === 0 && !list.isLoading && <p className="text-muted">{t('reviews.empty')}</p>}
        {reviews.map((r) => (
          <article key={r.id} className="border-b border-line pb-6">
            <div className="flex items-center justify-between gap-3">
              <Stars value={r.rating} />
              <time className="text-xs text-muted">{formatDate(r.created_at)}</time>
            </div>
            {r.title && <h4 className="mt-2 font-semibold">{r.title}</h4>}
            <p className="mt-2 leading-relaxed text-ink-soft">{r.comment}</p>
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold">
              {r.author_name}
              {r.city && <span className="font-normal text-muted">· {r.city}</span>}
              {r.is_verified && (
                <span className="inline-flex items-center gap-1 text-success">
                  <BadgeCheck className="size-3.5" /> {t('reviews.verified')}
                </span>
              )}
            </p>
          </article>
        ))}
        {list.hasNextPage && (
          <Button variant="outline" onClick={() => list.fetchNextPage()} loading={list.isFetchingNextPage}>
            {t('reviews.more')}
          </Button>
        )}
      </div>
    </div>
  )
}
