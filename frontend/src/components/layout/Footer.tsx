import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { useCategories, useSite } from '@/features/content/api'
import { whatsappLink } from '@/lib/hooks'

import { Logo } from './Header'

function SocialIcon({ name }: { name: 'instagram' | 'tiktok' | 'facebook' }) {
  const paths = {
    instagram:
      'M12 2.2c3.2 0 3.6 0 4.8.1 3.2.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.6a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4zm0 8.6a3.4 3.4 0 1 1 0-6.8 3.4 3.4 0 0 1 0 6.8zm5.4-9.9a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z',
    tiktok:
      'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z',
    facebook: 'M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2H8.2v3.2h2.6V21h3.2v-9.3h2.6l.4-3.2H14z',
  }
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d={paths[name]} />
    </svg>
  )
}

export function Footer() {
  const { t } = useTranslation()
  const { data } = useSite()
  const { data: categories } = useCategories()
  const s = data?.settings
  const socials = [
    { name: 'instagram' as const, url: s?.instagram_url },
    { name: 'tiktok' as const, url: s?.tiktok_url },
    { name: 'facebook' as const, url: s?.facebook_url },
  ].filter((x) => x.url)

  return (
    <footer className="mt-24 bg-ink text-bg/80 dark:bg-surface">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <Logo className="text-bg dark:text-ink" />
          <p className="max-w-xs text-sm leading-relaxed">{s?.tagline}</p>
          <div className="flex gap-2">
            {socials.map((x) => (
              <a key={x.name} href={x.url} target="_blank" rel="noreferrer" aria-label={x.name} className="grid size-10 place-items-center rounded-full border border-bg/20 transition hover:bg-bg hover:text-ink">
                <SocialIcon name={x.name} />
              </a>
            ))}
            {s?.whatsapp_number && (
              <a href={whatsappLink(s.whatsapp_number, '')} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid size-10 place-items-center rounded-full border border-bg/20 transition hover:bg-bg hover:text-ink">
                <MessageCircle className="size-4" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-bg dark:text-ink">{t('common.shop')}</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {categories?.slice(0, 10).map((c) => (
              <li key={c.id}>
                <Link to={`/boutique?category=${c.slug}`} className="hover:text-bg dark:hover:text-ink">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-bg dark:text-ink">{t('common.account')}</h3>
          <ul className="space-y-2 text-sm">
            {[
              ['/suivi', 'common.trackOrder'],
              ['/echange-reclamation', 'common.claims'],
              ['/faq', 'common.faq'],
              ['/a-propos', 'common.about'],
              ['/contact', 'common.contact'],
              ['/confidentialite', 'common.privacy'],
            ].map(([to, key]) => (
              <li key={to}>
                <Link to={to} className="hover:text-bg dark:hover:text-ink">
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <h3 className="mb-4 font-semibold text-bg dark:text-ink">{t('common.contact')}</h3>
          {s?.phone_primary && (
            <a href={`tel:${s.phone_primary.replace(/\s/g, '')}`} className="flex items-center gap-3 hover:text-bg">
              <Phone className="size-4 shrink-0" /> <span dir="ltr">{s.phone_primary}</span>
            </a>
          )}
          {s?.email && (
            <a href={`mailto:${s.email}`} className="flex items-center gap-3 hover:text-bg">
              <Mail className="size-4 shrink-0" /> {s.email}
            </a>
          )}
          {s?.opening_hours && (
            <p className="flex gap-3 whitespace-pre-line">
              <Clock className="mt-0.5 size-4 shrink-0" /> {s.opening_hours}
            </p>
          )}
          {data?.stores.slice(0, 2).map((st) => (
            <p key={st.id} className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0" /> {st.address}
            </p>
          ))}
        </div>
      </div>
      <div className="border-t border-bg/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-xs sm:flex-row">
          <p>
            © {new Date().getFullYear()} {s?.brand_name}
          </p>
          <p>{t('trust.cod')} · {t('trust.delivery')}</p>
        </div>
      </div>
    </footer>
  )
}
