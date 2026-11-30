import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Clock, Mail, MessageCircle, Phone, RefreshCw } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { apiErrorMessage, apiFieldErrors } from '@/api/client'
import { api } from '@/api/endpoints'
import { TrustBar } from '@/components/layout/TrustBar'
import { Button, ButtonLink } from '@/components/ui/Button'
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field'
import { Accordion, Skeleton } from '@/components/ui/misc'
import { usePageMeta, whatsappLink } from '@/lib/hooks'
import { phoneField, requiredText } from '@/lib/validation'

import { useSite } from './api'

function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="bg-sand">
      <div className="container-page py-14 text-center md:py-20">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
        {subtitle && <p className="mx-auto mt-4 max-w-xl text-ink-soft">{subtitle}</p>}
      </div>
    </div>
  )
}

function Prose({ children }: { children: ReactNode }) {
  return <div className="container-page max-w-3xl py-14 text-lg leading-relaxed whitespace-pre-line text-ink-soft">{children}</div>
}

export function AboutPage() {
  const { t } = useTranslation()
  const { data } = useSite()
  usePageMeta(t('common.about'))
  return (
    <div className="animate-fade-up">
      <PageHero eyebrow={data?.settings.brand_name} title={t('common.about')} subtitle={data?.settings.tagline} />
      <Prose>{data ? data.settings.about_text : <Skeleton className="h-40" />}</Prose>
      <div className="container-page">
        <TrustBar />
      </div>
    </div>
  )
}

export function PrivacyPage() {
  const { t } = useTranslation()
  const { data } = useSite()
  usePageMeta(t('common.privacy'))
  return (
    <div className="animate-fade-up">
      <PageHero title={t('common.privacy')} />
      <Prose>{data?.settings.privacy_text}</Prose>
    </div>
  )
}

export function FaqPage() {
  const { t } = useTranslation()
  const { data } = useSite()
  usePageMeta(t('common.faq'))
  return (
    <div className="animate-fade-up">
      <PageHero title={t('common.faq')} />
      <div className="container-page max-w-3xl py-14">
        <Accordion items={(data?.faqs ?? []).map((f) => ({ id: f.id, title: f.question, content: f.answer }))} />
      </div>
    </div>
  )
}

export function ContactPage() {
  const { t } = useTranslation()
  const { data } = useSite()
  usePageMeta(t('contact.title'))
  const s = data?.settings
  const schema = useMemo(
    () =>
      z.object({
        name: requiredText(t, 2),
        phone: z.string().trim().refine((v) => !v || phoneField(t).safeParse(v).success, { message: t('errors.phone') }),
        email: z.union([z.literal(''), z.email({ message: t('errors.email') })]),
        subject: z.string().max(160),
        message: requiredText(t, 5),
        website: z.string().max(0),
      }),
    [t],
  )
  type V = z.infer<typeof schema>
  const { register, handleSubmit, reset, setError, formState } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', email: '', subject: '', message: '', website: '' },
  })
  const send = useMutation({
    mutationFn: (v: V) => api.contact(v),
    onSuccess: () => {
      toast.success(t('contact.sent'))
      reset()
    },
    onError: (err) => {
      Object.entries(apiFieldErrors(err)).forEach(([k, m]) => setError(k as keyof V, { message: m }))
      toast.error(apiErrorMessage(err))
    },
  })
  const e = formState.errors

  return (
    <div className="animate-fade-up">
      <PageHero title={t('contact.title')} subtitle={t('contact.subtitle')} />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[1fr_380px]">
        <form className="card space-y-4 p-6 md:p-8" onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label={t('contact.name')} error={e.name?.message} {...register('name')} />
            <TextInput label={t('checkout.phone')} optional={t('common.optional')} type="tel" dir="ltr" error={e.phone?.message} {...register('phone')} />
          </div>
          <TextInput label={t('checkout.email')} optional={t('common.optional')} type="email" error={e.email?.message} {...register('email')} />
          <TextInput label={t('contact.subject')} optional={t('common.optional')} {...register('subject')} />
          <TextArea label={t('contact.message')} rows={5} error={e.message?.message} {...register('message')} />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -start-[9999px] opacity-0" {...register('website')} />
          <Button type="submit" size="lg" loading={send.isPending}>
            {t('common.send')}
          </Button>
        </form>
        <aside className="space-y-4">
          {s?.whatsapp_number && (
            <a href={whatsappLink(s.whatsapp_number, '')} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-2xl bg-[#25D366] p-5 font-semibold text-white">
              <MessageCircle className="size-6" /> {t('contact.whatsapp')}
            </a>
          )}
          <div className="card space-y-4 p-6 text-sm">
            {s?.phone_primary && (
              <p className="flex items-center gap-3">
                <Phone className="size-4 text-accent" /> <span dir="ltr">{s.phone_primary}</span>
                {s.phone_secondary && <span dir="ltr" className="text-muted">· {s.phone_secondary}</span>}
              </p>
            )}
            {s?.email && (
              <p className="flex items-center gap-3">
                <Mail className="size-4 text-accent" /> {s.email}
              </p>
            )}
            {s?.opening_hours && (
              <p className="flex gap-3 whitespace-pre-line">
                <Clock className="mt-0.5 size-4 shrink-0 text-accent" /> {s.opening_hours}
              </p>
            )}
          </div>
          {data?.stores.map((st) => (
            <div key={st.id} className="card p-5 text-sm">
              <p className="font-semibold">{st.name}</p>
              <p className="mt-1 text-muted">{st.address}</p>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}

export function ClaimsPage() {
  const { t } = useTranslation()
  const { data } = useSite()
  usePageMeta(t('claims.title'))
  const schema = useMemo(
    () =>
      z.object({
        claim_type: z.enum(['exchange', 'return', 'complaint', 'other']),
        order_number: z.string().trim().max(30),
        full_name: requiredText(t, 3),
        phone: phoneField(t),
        message: requiredText(t, 10),
        website: z.string().max(0),
      }),
    [t],
  )
  type V = z.infer<typeof schema>
  const { register, handleSubmit, reset, setError, formState } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: { claim_type: 'exchange', order_number: '', full_name: '', phone: '', message: '', website: '' },
  })
  const send = useMutation({
    mutationFn: (v: V) => api.claim(v),
    onSuccess: () => {
      toast.success(t('claims.sent'))
      reset()
    },
    onError: (err) => {
      Object.entries(apiFieldErrors(err)).forEach(([k, m]) => setError(k as keyof V, { message: m }))
      toast.error(apiErrorMessage(err))
    },
  })
  const e = formState.errors

  return (
    <div className="animate-fade-up">
      <PageHero title={t('claims.title')} subtitle={t('claims.subtitle')} />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[1fr_380px]">
        <form className="card space-y-4 p-6 md:p-8" onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput label={t('claims.type')} {...register('claim_type')}>
              {(['exchange', 'return', 'complaint', 'other'] as const).map((k) => (
                <option key={k} value={k}>
                  {t(`claims.${k}`)}
                </option>
              ))}
            </SelectInput>
            <TextInput label={t('claims.orderNumber')} optional={t('common.optional')} placeholder="MP-000123" {...register('order_number')} />
            <TextInput label={t('checkout.fullName')} error={e.full_name?.message} {...register('full_name')} />
            <TextInput label={t('checkout.phone')} type="tel" dir="ltr" error={e.phone?.message} {...register('phone')} />
          </div>
          <TextArea label={t('claims.message')} rows={5} error={e.message?.message} {...register('message')} />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -start-[9999px] opacity-0" {...register('website')} />
          <Button type="submit" size="lg" loading={send.isPending}>
            {t('common.send')}
          </Button>
        </form>
        <aside className="card h-fit space-y-3 p-6">
          <h2 className="flex items-center gap-2 font-display text-xl">
            <RefreshCw className="size-5 text-accent" /> {t('claims.policy')}
          </h2>
          <p className="text-sm leading-relaxed whitespace-pre-line text-ink-soft">{data?.settings.exchange_policy}</p>
        </aside>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  usePageMeta(t('notFound.title'))
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-8xl text-accent">404</p>
      <h1 className="mt-4 font-display text-3xl">{t('notFound.title')}</h1>
      <p className="mt-2 text-ink-soft">{t('notFound.subtitle')}</p>
      <ButtonLink to="/" className="mt-8">
        {t('notFound.cta')}
      </ButtonLink>
    </div>
  )
}
