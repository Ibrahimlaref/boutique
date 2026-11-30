import { Ruler } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Modal } from '@/components/ui/Drawer'

const ROWS: [string, string][] = [
  ['35', '22.5'],
  ['36', '23'],
  ['37', '23.5 – 24'],
  ['38', '24.5'],
  ['39', '25 – 25.5'],
  ['40', '26'],
  ['41', '26.5 – 27'],
]

export function SizeGuideButton() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4">
        <Ruler className="size-3.5" /> {t('product.sizeGuide')}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('sizeGuide.title')}>
        <p className="mb-5 text-sm text-ink-soft">{t('sizeGuide.intro')}</p>
        <table className="w-full overflow-hidden rounded-xl text-sm">
          <thead className="bg-sand text-start">
            <tr>
              <th className="px-4 py-3 text-start font-semibold">{t('sizeGuide.eu')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('sizeGuide.cm')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map(([eu, cm]) => (
              <tr key={eu}>
                <td className="px-4 py-2.5 font-semibold">{eu}</td>
                <td className="px-4 py-2.5 tabular-nums">{cm}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-5 rounded-xl bg-accent/10 p-4 text-sm text-ink-soft">{t('sizeGuide.tip')}</p>
      </Modal>
    </>
  )
}
