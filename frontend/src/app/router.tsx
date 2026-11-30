import { lazy, Suspense } from 'react'
import { createBrowserRouter, isRouteErrorResponse, useRouteError } from 'react-router'

import { StoreLayout } from '@/components/layout/StoreLayout'
import { ButtonLink } from '@/components/ui/Button'
import { PageSpinner } from '@/components/ui/Spinner'
import { AccountLayout, AddressesPage, LoginPage, MyOrdersPage, ProfilePage, RegisterPage, RequireAuth, WishlistPage } from '@/features/account/pages'
import { ShopPage } from '@/features/catalog/ShopPage'
import { CartPage, CheckoutPage, OrderSuccessPage, TrackOrderPage } from '@/features/checkout/pages'
import { AboutPage, ClaimsPage, ContactPage, FaqPage, NotFoundPage, PrivacyPage } from '@/features/content/pages'
import { HomePage } from '@/features/home/HomePage'
import { ProductPage } from '@/features/product/ProductPage'

// The staff dashboard is a separate chunk: customers never download it.
const DashboardApp = lazy(() => import('@/features/dashboard/DashboardApp'))

function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : 'Erreur'
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-display text-3xl">Oups…</p>
      <p className="text-muted">{message}</p>
      <ButtonLink to="/">Accueil</ButtonLink>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <StoreLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'boutique', element: <ShopPage /> },
      { path: 'produit/:slug', element: <ProductPage /> },
      { path: 'panier', element: <CartPage /> },
      { path: 'commande', element: <CheckoutPage /> },
      { path: 'commande/merci/:number', element: <OrderSuccessPage /> },
      { path: 'suivi', element: <TrackOrderPage /> },
      { path: 'favoris', element: <WishlistPage /> },
      { path: 'connexion', element: <LoginPage /> },
      { path: 'inscription', element: <RegisterPage /> },
      {
        path: 'compte',
        element: (
          <RequireAuth>
            <AccountLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <MyOrdersPage /> },
          { path: 'adresses', element: <AddressesPage /> },
          { path: 'profil', element: <ProfilePage /> },
        ],
      },
      { path: 'a-propos', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'echange-reclamation', element: <ClaimsPage /> },
      { path: 'faq', element: <FaqPage /> },
      { path: 'confidentialite', element: <PrivacyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/dashboard/*',
    errorElement: <RouteError />,
    element: (
      <RequireAuth staff>
        <Suspense fallback={<PageSpinner />}>
          <DashboardApp />
        </Suspense>
      </RequireAuth>
    ),
  },
])
