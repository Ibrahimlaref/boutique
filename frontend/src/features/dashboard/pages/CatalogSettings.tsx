import type { AdminCategory, AdminColor, AdminSize } from '@/api/types'
import { Badge } from '@/components/ui/misc'

import { CrudSection } from '../Crud'
import { PageHeader } from '../ui'

export function CatalogSettingsPage() {
  return (
    <div className="space-y-10">
      <PageHeader title="Catégories & attributs" subtitle="Catégories du menu, couleurs et pointures disponibles." />
      <CrudSection<AdminCategory & { id: number }>
        resource="categories"
        title="Catégories"
        defaults={{ is_active: true, order: 0 }}
        fields={[
          { name: 'name_fr', label: 'Nom (FR)', half: true },
          { name: 'name_ar', label: 'Nom (AR)', half: true, rtl: true },
          { name: 'description_fr', label: 'Description (FR)', type: 'textarea' },
          { name: 'description_ar', label: 'Description (AR)', type: 'textarea', rtl: true },
          { name: 'image', label: 'Image', type: 'image' },
          { name: 'order', label: 'Ordre', type: 'number', half: true },
          { name: 'slug', label: 'Slug (URL)', half: true, hint: 'Généré automatiquement si vide' },
          { name: 'is_active', label: 'Visible', type: 'bool', half: true },
          { name: 'is_featured', label: 'Grande tuile accueil', type: 'bool', half: true },
        ]}
        columns={[
          {
            label: 'Catégorie',
            render: (c) => (
              <span className="flex items-center gap-3">
                {c.image && <img src={c.image} alt="" className="size-10 rounded-lg object-cover" />}
                <span>
                  <span className="block font-medium">{c.name_fr}</span>
                  <span className="text-xs text-muted" dir="rtl">{c.name_ar}</span>
                </span>
              </span>
            ),
          },
          { label: 'Produits', render: (c) => <span className="tabular-nums">{c.product_count}</span> },
          { label: 'Ordre', render: (c) => <span className="tabular-nums">{c.order}</span> },
          { label: 'Statut', render: (c) => <span className="flex gap-1">{c.is_active ? <Badge tone="success">Visible</Badge> : <Badge>Masquée</Badge>}{c.is_featured && <Badge tone="dark">Vedette</Badge>}</span> },
        ]}
      />
      <div className="grid gap-10 xl:grid-cols-2">
        <CrudSection<AdminColor & { id: number }>
          resource="colors"
          title="Couleurs"
          defaults={{ hex: '#000000' }}
          fields={[
            { name: 'name_fr', label: 'Nom (FR)', half: true },
            { name: 'name_ar', label: 'Nom (AR)', half: true, rtl: true },
            { name: 'hex', label: 'Couleur', type: 'color' },
          ]}
          columns={[
            { label: 'Couleur', render: (c) => <span className="flex items-center gap-2"><span className="size-5 rounded-full border border-black/10" style={{ background: c.hex }} /> {c.name_fr}</span> },
            { label: 'Arabe', render: (c) => <span dir="rtl">{c.name_ar}</span> },
          ]}
        />
        <CrudSection<AdminSize & { id: number }>
          resource="sizes"
          title="Pointures"
          fields={[
            { name: 'label', label: 'Pointure', half: true },
            { name: 'order', label: 'Ordre', type: 'number', half: true },
          ]}
          columns={[
            { label: 'Pointure', render: (s) => <span className="font-semibold">{s.label}</span> },
            { label: 'Ordre', render: (s) => s.order },
          ]}
        />
      </div>
    </div>
  )
}
