import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiErrorMessage, http } from '@/api/client'
import type { AdminFAQ, AdminSettings, AdminSlide } from '@/api/types'
import { Badge, Stars } from '@/components/ui/misc'
import { PageSpinner } from '@/components/ui/Spinner'

import { AutoForm, CrudSection, type FieldDef } from '../Crud'
import { PageHeader, Panel, Tabs } from '../ui'

const SETTINGS_FIELDS: FieldDef[] = [
  { name: 'brand_name', label: 'Nom de la boutique', half: true },
  { name: 'free_shipping_threshold', label: 'Livraison offerte dès (DA)', type: 'number', half: true, hint: 'Vide = jamais' },
  { name: 'tagline_fr', label: 'Slogan (FR)', half: true },
  { name: 'tagline_ar', label: 'Slogan (AR)', half: true, rtl: true },
  { name: 'announcement_fr', label: "Bandeau d'annonce (FR)", hint: 'Séparez les messages par « · »' },
  { name: 'announcement_ar', label: "Bandeau d'annonce (AR)", rtl: true },
  { name: 'phone_primary', label: 'Téléphone principal', half: true },
  { name: 'phone_secondary', label: 'Téléphone secondaire', half: true },
  { name: 'whatsapp_number', label: 'WhatsApp (format 2135XXXXXXXX)', half: true },
  { name: 'email', label: 'Email', half: true },
  { name: 'instagram_url', label: 'Instagram', half: true },
  { name: 'tiktok_url', label: 'TikTok', half: true },
  { name: 'facebook_url', label: 'Facebook', half: true },
  { name: 'opening_hours_fr', label: 'Horaires (FR)', type: 'textarea' },
  { name: 'opening_hours_ar', label: 'Horaires (AR)', type: 'textarea', rtl: true },
  { name: 'about_text_fr', label: 'À propos (FR)', type: 'textarea' },
  { name: 'about_text_ar', label: 'À propos (AR)', type: 'textarea', rtl: true },
  { name: 'exchange_policy_fr', label: "Politique d'échange (FR)", type: 'textarea' },
  { name: 'exchange_policy_ar', label: "Politique d'échange (AR)", type: 'textarea', rtl: true },
  { name: 'privacy_text_fr', label: 'Confidentialité (FR)', type: 'textarea' },
  { name: 'privacy_text_ar', label: 'Confidentialité (AR)', type: 'textarea', rtl: true },
]

function SettingsForm() {
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['dash', 'settings'], queryFn: () => http.get<AdminSettings>('/dashboard/settings/').then((r) => r.data) })
  const save = useMutation({
    mutationFn: (v: Record<string, unknown>) => http.patch<AdminSettings>('/dashboard/settings/', v).then((r) => r.data),
    onSuccess: (d) => {
      qc.setQueryData(['dash', 'settings'], d)
      qc.invalidateQueries({ queryKey: ['site'] })
      toast.success('Réglages enregistrés')
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  if (!data) return <PageSpinner />
  return (
    <Panel>
      <AutoForm fields={SETTINGS_FIELDS} initial={data} onSubmit={(v) => save.mutate(v)} loading={save.isPending} />
    </Panel>
  )
}

type Tab = 'settings' | 'slides' | 'faq' | 'stores' | 'testimonials'

export function ContentPage() {
  const [tab, setTab] = useState<Tab>('settings')
  return (
    <div>
      <PageHeader title="Contenu & réglages" subtitle="Textes, coordonnées, bannières d'accueil, FAQ, boutiques et témoignages." />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: 'settings', label: 'Réglages' },
          { value: 'slides', label: "Bannières d'accueil" },
          { value: 'faq', label: 'FAQ' },
          { value: 'stores', label: 'Boutiques' },
          { value: 'testimonials', label: 'Témoignages' },
        ]}
      />
      {tab === 'settings' && <SettingsForm />}
      {tab === 'slides' && (
        <CrudSection<AdminSlide & { id: number }>
          resource="slides"
          title="Bannières"
          defaults={{ is_active: true, order: 0, cta_link: '/boutique' }}
          fields={[
            { name: 'title_fr', label: 'Titre (FR)', half: true },
            { name: 'title_ar', label: 'Titre (AR)', half: true, rtl: true },
            { name: 'subtitle_fr', label: 'Sous-titre (FR)', half: true },
            { name: 'subtitle_ar', label: 'Sous-titre (AR)', half: true, rtl: true },
            { name: 'cta_label_fr', label: 'Bouton (FR)', half: true },
            { name: 'cta_label_ar', label: 'Bouton (AR)', half: true, rtl: true },
            { name: 'cta_link', label: 'Lien du bouton', half: true, hint: 'ex. /boutique?category=boots' },
            { name: 'order', label: 'Ordre', type: 'number', half: true },
            { name: 'image', label: 'Image (1600×760 conseillé)', type: 'image' },
            { name: 'is_active', label: 'Active', type: 'bool' },
          ]}
          columns={[
            { label: 'Bannière', render: (s) => <span className="flex items-center gap-3">{s.image && <img src={s.image} alt="" className="h-12 w-24 rounded-lg object-cover" />}<span className="font-medium">{s.title_fr}</span></span> },
            { label: 'Lien', render: (s) => <span className="font-mono text-xs">{s.cta_link}</span> },
            { label: 'Ordre', render: (s) => s.order },
            { label: 'Statut', render: (s) => (s.is_active ? <Badge tone="success">Active</Badge> : <Badge>Masquée</Badge>) },
          ]}
        />
      )}
      {tab === 'faq' && (
        <CrudSection<AdminFAQ & { id: number }>
          resource="faqs"
          title="Questions"
          defaults={{ is_active: true, order: 0 }}
          fields={[
            { name: 'question_fr', label: 'Question (FR)' },
            { name: 'answer_fr', label: 'Réponse (FR)', type: 'textarea' },
            { name: 'question_ar', label: 'Question (AR)', rtl: true },
            { name: 'answer_ar', label: 'Réponse (AR)', type: 'textarea', rtl: true },
            { name: 'order', label: 'Ordre', type: 'number', half: true },
            { name: 'is_active', label: 'Visible', type: 'bool', half: true },
          ]}
          columns={[
            { label: 'Question', render: (f) => <span className="font-medium">{f.question_fr}</span> },
            { label: 'Ordre', render: (f) => f.order },
            { label: 'Statut', render: (f) => (f.is_active ? <Badge tone="success">Visible</Badge> : <Badge>Masquée</Badge>) },
          ]}
        />
      )}
      {tab === 'stores' && (
        <CrudSection<{ id: number; name_fr: string; address_fr: string; phone: string }>
          resource="stores"
          title="Boutiques physiques"
          fields={[
            { name: 'name_fr', label: 'Nom (FR)', half: true },
            { name: 'name_ar', label: 'Nom (AR)', half: true, rtl: true },
            { name: 'address_fr', label: 'Adresse (FR)', half: true },
            { name: 'address_ar', label: 'Adresse (AR)', half: true, rtl: true },
            { name: 'hours_fr', label: 'Horaires (FR)', half: true },
            { name: 'hours_ar', label: 'Horaires (AR)', half: true, rtl: true },
            { name: 'phone', label: 'Téléphone', half: true },
            { name: 'map_url', label: 'Lien Google Maps', half: true },
            { name: 'order', label: 'Ordre', type: 'number', half: true },
          ]}
          columns={[
            { label: 'Boutique', render: (s) => <span className="font-medium">{s.name_fr}</span> },
            { label: 'Adresse', render: (s) => s.address_fr },
            { label: 'Téléphone', render: (s) => s.phone },
          ]}
        />
      )}
      {tab === 'testimonials' && (
        <CrudSection<{ id: number; name: string; city: string; rating: number; text_fr: string; is_active: boolean }>
          resource="testimonials"
          title="Témoignages (accueil)"
          defaults={{ rating: 5, is_active: true, order: 0 }}
          fields={[
            { name: 'name', label: 'Nom', half: true },
            { name: 'city', label: 'Ville', half: true },
            { name: 'text_fr', label: 'Texte (FR)', type: 'textarea' },
            { name: 'text_ar', label: 'Texte (AR)', type: 'textarea', rtl: true },
            { name: 'rating', label: 'Note (1-5)', type: 'number', half: true },
            { name: 'order', label: 'Ordre', type: 'number', half: true },
            { name: 'is_active', label: 'Visible', type: 'bool' },
          ]}
          columns={[
            { label: 'Client', render: (t) => <span className="font-medium">{t.name} <span className="text-muted">· {t.city}</span></span> },
            { label: 'Note', render: (t) => <Stars value={t.rating} /> },
            { label: 'Texte', render: (t) => <span className="line-clamp-1 text-ink-soft">{t.text_fr}</span> },
            { label: 'Statut', render: (t) => (t.is_active ? <Badge tone="success">Visible</Badge> : <Badge>Masqué</Badge>) },
          ]}
        />
      )}
    </div>
  )
}
