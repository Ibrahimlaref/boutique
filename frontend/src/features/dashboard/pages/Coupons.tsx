import type { AdminCoupon } from '@/api/types'
import { Badge } from '@/components/ui/misc'
import { formatDate, formatPrice } from '@/lib/format'

import { CrudSection } from '../Crud'
import { PageHeader } from '../ui'

export function CouponsPage() {
  return (
    <div>
      <PageHeader title="Codes promo" subtitle="Réduction en pourcentage ou montant fixe, livraison offerte, limites d'utilisation." />
      <CrudSection<AdminCoupon & { id: number }>
        resource="coupons"
        title="Codes"
        defaults={{ discount_type: 'percent', value: 10, min_subtotal: 0, is_active: true, free_shipping: false }}
        fields={[
          { name: 'code', label: 'Code', half: true, hint: 'Mis en majuscules automatiquement' },
          { name: 'discount_type', label: 'Type', type: 'select', half: true, options: [{ value: 'percent', label: 'Pourcentage (%)' }, { value: 'fixed', label: 'Montant fixe (DA)' }] },
          { name: 'value', label: 'Valeur', type: 'number', half: true },
          { name: 'min_subtotal', label: 'Minimum de commande (DA)', type: 'number', half: true },
          { name: 'max_uses', label: "Nombre max d'utilisations", type: 'number', half: true, hint: 'Vide = illimité' },
          { name: 'description', label: 'Description interne', half: true },
          { name: 'starts_at', label: 'Début', type: 'datetime', half: true },
          { name: 'ends_at', label: 'Fin', type: 'datetime', half: true },
          { name: 'free_shipping', label: 'Livraison offerte', type: 'bool', half: true },
          { name: 'is_active', label: 'Actif', type: 'bool', half: true },
        ]}
        columns={[
          { label: 'Code', render: (c) => <span className="font-mono font-semibold">{c.code}</span> },
          {
            label: 'Avantage',
            render: (c) => (
              <span>
                {c.value > 0 && (c.discount_type === 'percent' ? `−${c.value}%` : `−${formatPrice(c.value)}`)}
                {c.value > 0 && c.free_shipping && ' + '}
                {c.free_shipping && 'livraison offerte'}
                {c.min_subtotal > 0 && <span className="block text-xs text-muted">dès {formatPrice(c.min_subtotal)}</span>}
              </span>
            ),
          },
          { label: 'Utilisations', render: (c) => <span className="tabular-nums">{c.used_count}{c.max_uses != null && ` / ${c.max_uses}`}</span> },
          { label: 'Validité', render: (c) => <span className="text-xs text-muted">{c.ends_at ? `jusqu'au ${formatDate(c.ends_at)}` : 'Sans limite'}</span> },
          { label: 'Statut', render: (c) => (c.is_active ? <Badge tone="success">Actif</Badge> : <Badge>Inactif</Badge>) },
        ]}
      />
    </div>
  )
}
