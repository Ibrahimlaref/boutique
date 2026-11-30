import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Heart, LogOut, MapPin, Package, Pencil, Trash2, User as UserIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'

import { apiErrorMessage, apiFieldErrors } from '@/api/client'
import { api } from '@/api/endpoints'
import type { Address, AuthResponse } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Drawer'
import { SelectInput, TextInput } from '@/components/ui/Field'
import { Badge, EmptyState } from '@/components/ui/misc'
import { PageSpinner } from '@/components/ui/Spinner'
import { ProductGrid } from '@/features/catalog/ProductCard'
import { OrderDetails, OrderTimeline } from '@/features/checkout/pages'
import { useWilayas } from '@/features/content/api'
import { mergeGuestWishlist, useWishlist } from '@/features/wishlist/useWishlist'
import { cn } from '@/lib/cn'
import { formatDate, formatPrice } from '@/lib/format'
import { usePageMeta } from '@/lib/hooks'
import { phoneField, requiredText } from '@/lib/validation'
import { useAuth } from '@/stores/auth'

export function RequireAuth({ staff, children }: { staff?: boolean; children: React.ReactNode }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <PageSpinner />
  if (!user) return <Navigate to={`/connexion?next=${encodeURIComponent(location.pathname)}`} replace />
  if (staff && !user.is_staff) return <Navigate to="/" replace />
  return <>{children}</>
}

/** Where to go after login: ?next=… (same-site path only), else dashboard for staff, account for customers. */
function postLoginTarget(isStaff: boolean) {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && next.startsWith('/') && !next.startsWith('//') ? next : isStaff ? '/dashboard' : '/compte'
}

function useAuthSuccess() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const setSession = useAuth((s) => s.setSession)
  return async (data: AuthResponse) => {
    setSession(data.access, data.user)
    await mergeGuestWishlist()
    qc.invalidateQueries({ queryKey: ['wishlist'] })
    navigate(postLoginTarget(!!data.user.is_staff), { replace: true })
  }
}

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="container-page flex min-h-[70vh] max-w-md animate-fade-up flex-col justify-center py-12">
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
      {children}
      <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      <p className="mt-8 rounded-2xl bg-sand p-4 text-center text-xs text-ink-soft">{t('account.guestNote')}</p>
    </div>
  )
}

export function LoginPage() {
  const { t } = useTranslation()
  usePageMeta(t('common.login'))
  const onSuccess = useAuthSuccess()
  const schema = useMemo(() => z.object({ email: z.email({ message: t('errors.email') }), password: requiredText(t) }), [t])
  type V = z.infer<typeof schema>
  const { register, handleSubmit, formState } = useForm<V>({ resolver: zodResolver(schema) })
  const login = useMutation({ mutationFn: api.login, onSuccess, onError: (e) => toast.error(apiErrorMessage(e)) })
  const current = useAuth((s) => s.user)
  if (current) return <Navigate to={postLoginTarget(!!current.is_staff)} replace />

  return (
    <AuthShell
      title={t('account.loginTitle')}
      subtitle={t('account.loginSub')}
      footer={
        <>
          {t('account.noAccount')}{' '}
          <Link to={`/inscription${location.search}`} className="font-semibold text-ink underline underline-offset-4">
            {t('common.register')}
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit((v) => login.mutate(v))} noValidate>
        <TextInput label={t('checkout.email')} type="email" autoComplete="email" error={formState.errors.email?.message} {...register('email')} />
        <TextInput label={t('account.password')} type="password" autoComplete="current-password" error={formState.errors.password?.message} {...register('password')} />
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
          {t('common.login')}
        </Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { t } = useTranslation()
  usePageMeta(t('common.register'))
  const onSuccess = useAuthSuccess()
  const schema = useMemo(
    () =>
      z.object({
        first_name: requiredText(t),
        last_name: z.string().trim(),
        email: z.email({ message: t('errors.email') }),
        phone: z.string().trim().refine((v) => !v || phoneField(t).safeParse(v).success, { message: t('errors.phone') }),
        password: z.string().min(8, { message: t('account.passwordHint') }),
      }),
    [t],
  )
  type V = z.infer<typeof schema>
  const { register, handleSubmit, formState, setError } = useForm<V>({ resolver: zodResolver(schema) })
  const reg = useMutation({
    mutationFn: api.register,
    onSuccess,
    onError: (e) => {
      const fields = apiFieldErrors(e)
      Object.entries(fields).forEach(([k, m]) => setError((k === 'non_field_errors' ? 'password' : k) as keyof V, { message: m }))
      if (!Object.keys(fields).length) toast.error(apiErrorMessage(e))
    },
  })
  const e = formState.errors

  return (
    <AuthShell
      title={t('account.registerTitle')}
      subtitle={t('account.registerSub')}
      footer={
        <>
          {t('account.haveAccount')}{' '}
          <Link to={`/connexion${location.search}`} className="font-semibold text-ink underline underline-offset-4">
            {t('common.login')}
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit((v) => reg.mutate(v))} noValidate>
        <div className="grid grid-cols-2 gap-4">
          <TextInput label={t('account.firstName')} autoComplete="given-name" error={e.first_name?.message} {...register('first_name')} />
          <TextInput label={t('account.lastName')} autoComplete="family-name" {...register('last_name')} />
        </div>
        <TextInput label={t('checkout.email')} type="email" autoComplete="email" error={e.email?.message} {...register('email')} />
        <TextInput label={t('checkout.phone')} optional={t('common.optional')} type="tel" dir="ltr" error={e.phone?.message} {...register('phone')} />
        <TextInput label={t('account.password')} type="password" autoComplete="new-password" hint={t('account.passwordHint')} error={e.password?.message} {...register('password')} />
        <Button type="submit" size="lg" className="w-full" loading={reg.isPending}>
          {t('common.register')}
        </Button>
      </form>
    </AuthShell>
  )
}

export function AccountLayout() {
  const { t } = useTranslation()
  const { user, clear } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  usePageMeta(t('account.title'))
  const logout = async () => {
    await api.logout().catch(() => undefined)
    clear()
    qc.removeQueries({ queryKey: ['wishlist'] })
    qc.removeQueries({ queryKey: ['my-orders'] })
    navigate('/')
  }
  const links = [
    { to: '/compte', end: true, icon: Package, label: t('account.orders') },
    { to: '/compte/adresses', icon: MapPin, label: t('account.addresses') },
    { to: '/compte/profil', icon: UserIcon, label: t('account.profile') },
    { to: '/favoris', icon: Heart, label: t('common.wishlist') },
  ]
  return (
    <div className="container-page animate-fade-up pt-10">
      <p className="eyebrow">{t('account.title')}</p>
      <h1 className="mt-2 mb-8 font-display text-4xl">{t('account.hello', { name: user?.first_name || user?.email })}</h1>
      <div className="grid gap-10 md:grid-cols-[220px_1fr]">
        <nav className="scrollbar-none flex gap-1 overflow-x-auto md:flex-col">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => cn('flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition', isActive ? 'bg-ink text-bg' : 'hover:bg-sand')}>
              <l.icon className="size-4" /> {l.label}
            </NavLink>
          ))}
          {user?.is_staff && (
            <Link to="/dashboard" className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-sand">
              ⚙ Dashboard
            </Link>
          )}
          <button onClick={logout} className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-start text-sm font-medium text-danger hover:bg-danger/10">
            <LogOut className="size-4" /> {t('common.logout')}
          </button>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export function MyOrdersPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({ queryKey: ['my-orders'], queryFn: api.myOrders })
  const [open, setOpen] = useState<number | null>(null)
  if (isLoading) return <PageSpinner />
  if (!data?.results.length) return <EmptyState icon={<Package className="size-7" />} title={t('account.noOrders')} />
  return (
    <ul className="space-y-4">
      {data.results.map((o) => (
        <li key={o.id} className="card overflow-hidden">
          <button className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-start" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
            <span>
              <span className="block font-semibold">
                {t('account.order')} {o.number}
              </span>
              <span className="text-sm text-muted">{t('account.placedOn', { date: formatDate(o.created_at) })}</span>
            </span>
            <span className="flex items-center gap-3">
              <Badge tone={o.status === 'delivered' ? 'success' : o.status === 'cancelled' || o.status === 'returned' ? 'danger' : 'neutral'}>{t(`status.${o.status}`)}</Badge>
              <span className="font-bold tabular-nums">{formatPrice(o.total)}</span>
            </span>
          </button>
          {open === o.id && (
            <div className="space-y-5 border-t border-line p-5">
              <OrderTimeline status={o.status} />
              <OrderDetails order={o} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

function AddressForm({ initial, onDone }: { initial?: Address; onDone: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data: wilayas } = useWilayas()
  const schema = useMemo(
    () =>
      z.object({
        label: z.string().max(40),
        full_name: requiredText(t, 3),
        phone: phoneField(t),
        wilaya: z.string().min(1, { message: t('errors.required') }),
        commune: requiredText(t),
        address: z.string().max(255),
        is_default: z.boolean(),
      }),
    [t],
  )
  type V = z.infer<typeof schema>
  const { register, handleSubmit, formState } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? { ...initial, wilaya: String(initial.wilaya), label: initial.label ?? '', address: initial.address ?? '', is_default: !!initial.is_default }
      : { label: '', full_name: '', phone: '', wilaya: '', commune: '', address: '', is_default: false },
  })
  const save = useMutation({
    mutationFn: (v: V) => api.saveAddress({ ...v, wilaya: Number(v.wilaya), id: initial?.id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] })
      toast.success(t('account.saved'))
      onDone()
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  const e = formState.errors
  return (
    <form className="space-y-4" onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
      <TextInput label={t('account.label')} placeholder={t('account.labelPlaceholder')} optional={t('common.optional')} {...register('label')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label={t('checkout.fullName')} error={e.full_name?.message} {...register('full_name')} />
        <TextInput label={t('checkout.phone')} type="tel" dir="ltr" error={e.phone?.message} {...register('phone')} />
        <SelectInput label={t('checkout.wilaya')} error={e.wilaya?.message} {...register('wilaya')}>
          <option value="">{t('checkout.chooseWilaya')}</option>
          {wilayas?.map((w) => (
            <option key={w.id} value={w.id}>
              {String(w.code).padStart(2, '0')} - {w.name}
            </option>
          ))}
        </SelectInput>
        <TextInput label={t('checkout.commune')} error={e.commune?.message} {...register('commune')} />
      </div>
      <TextInput label={t('checkout.address')} {...register('address')} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--accent)]" {...register('is_default')} /> {t('account.makeDefault')}
      </label>
      <Button type="submit" loading={save.isPending}>
        {t('common.save')}
      </Button>
    </form>
  )
}

export function AddressesPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['addresses'], queryFn: api.addresses })
  const [editing, setEditing] = useState<Address | 'new' | null>(null)
  const del = useMutation({ mutationFn: api.deleteAddress, onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }) })
  if (isLoading) return <PageSpinner />
  return (
    <div>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setEditing('new')}>{t('account.addAddress')}</Button>
      </div>
      {!data?.length ? (
        <EmptyState icon={<MapPin className="size-7" />} title={t('account.noAddresses')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a.id} className="card space-y-1 p-5 text-sm">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold">{a.label || a.full_name}</span>
                {a.is_default && <Badge tone="dark">{t('account.default')}</Badge>}
              </div>
              <p>{a.full_name}</p>
              <p dir="ltr" className="rtl:text-end">{a.phone}</p>
              <p className="text-muted">{[a.address, a.commune, a.wilaya_name].filter(Boolean).join(', ')}</p>
              <div className="flex gap-2 pt-3">
                <Button size="sm" variant="outline" icon={<Pencil className="size-3.5" />} onClick={() => setEditing(a)}>
                  {t('common.edit')}
                </Button>
                <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => del.mutate(a.id)}>
                  {t('common.delete')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('account.addAddress') : t('common.edit')}>
        {editing && <AddressForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  )
}

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ first_name: user?.first_name ?? '', last_name: user?.last_name ?? '', phone: user?.phone ?? '' })
  const [pw, setPw] = useState({ current_password: '', new_password: '' })
  const save = useMutation({
    mutationFn: () => api.updateMe(form),
    onSuccess: (u) => {
      setUser(u)
      toast.success(t('account.saved'))
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  const changePw = useMutation({
    mutationFn: () => api.changePassword(pw),
    onSuccess: () => {
      setPw({ current_password: '', new_password: '' })
      toast.success(t('account.saved'))
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  })
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        <h2 className="font-display text-xl">{t('account.profile')}</h2>
        <TextInput label={t('checkout.email')} value={user?.email ?? ''} disabled />
        <div className="grid grid-cols-2 gap-4">
          <TextInput label={t('account.firstName')} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
          <TextInput label={t('account.lastName')} value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </div>
        <TextInput label={t('checkout.phone')} type="tel" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Button type="submit" loading={save.isPending}>
          {t('common.save')}
        </Button>
      </form>
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); changePw.mutate() }}>
        <h2 className="font-display text-xl">{t('account.changePassword')}</h2>
        <TextInput label={t('account.currentPassword')} type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
        <TextInput label={t('account.newPassword')} type="password" autoComplete="new-password" hint={t('account.passwordHint')} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
        <Button type="submit" variant="outline" loading={changePw.isPending} disabled={!pw.current_password || pw.new_password.length < 8}>
          {t('account.changePassword')}
        </Button>
      </form>
    </div>
  )
}

export function WishlistPage() {
  const { t } = useTranslation()
  usePageMeta(t('common.wishlist'))
  const loggedIn = !!useAuth((s) => s.user)
  const { ids, products, loading } = useWishlist()
  // guests: one request for all saved ids
  const all = useQuery({
    queryKey: ['products', { ids }],
    queryFn: () => api.products({ ids: ids.join(','), page_size: 100 }),
    enabled: !loggedIn && ids.length > 0,
  })
  const list = loggedIn ? products : all.data?.results

  return (
    <div className="container-page animate-fade-up pt-10">
      <h1 className="mb-8 font-display text-4xl">{t('common.wishlist')}</h1>
      {!ids.length ? (
        <EmptyState icon={<Heart className="size-7" />} title={t('common.noResults')}>
          <Link to="/boutique" className="font-semibold underline underline-offset-4">
            {t('cart.emptyCta')}
          </Link>
        </EmptyState>
      ) : (
        <ProductGrid products={list} loading={loading || all.isLoading} skeletons={Math.min(ids.length, 8)} />
      )}
    </div>
  )
}
