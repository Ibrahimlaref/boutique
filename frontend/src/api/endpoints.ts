import { http } from './client'
import type {
  Address,
  AddressInput,
  AuthResponse,
  Category,
  Color,
  Commune,
  Order,
  OrderCreate,
  Paginated,
  ProductDetail,
  ProductList,
  ProductNeighbor,
  QuoteResponse,
  Review,
  ReviewSummary,
  SearchSuggestion,
  SiteContent,
  Size,
  User,
  Wilaya,
} from './types'

export type ProductQuery = Record<string, string | number | boolean | undefined>

const get = <T>(url: string, params?: object) => http.get<T>(url, { params }).then((r) => r.data)
const post = <T>(url: string, body?: unknown) => http.post<T>(url, body).then((r) => r.data)

export const api = {
  site: () => get<SiteContent>('/content/site/'),
  contact: (body: Record<string, string>) => post('/content/contact/', body),
  claim: (body: Record<string, string>) => post('/claims/', body),

  categories: () => get<Category[]>('/categories/'),
  colors: () => get<Color[]>('/colors/'),
  sizes: () => get<Size[]>('/sizes/'),
  products: (params: ProductQuery) => get<Paginated<ProductList>>('/products/', params),
  product: (slug: string) => get<ProductDetail>(`/products/${slug}/`),
  related: (slug: string) => get<ProductList[]>(`/products/${slug}/related/`),
  neighbors: (slug: string) =>
    get<{ previous: ProductNeighbor | null; next: ProductNeighbor | null }>(`/products/${slug}/neighbors/`),
  suggest: (q: string) => get<SearchSuggestion>('/search/suggest/', { q }),

  reviews: (slug: string, page = 1) => get<Paginated<Review>>(`/products/${slug}/reviews/`, { page }),
  reviewSummary: (slug: string) => get<ReviewSummary>(`/products/${slug}/reviews/summary/`),
  addReview: (slug: string, body: { rating: number; title?: string; comment: string; city?: string }) =>
    post<Review & { detail: string }>(`/products/${slug}/reviews/`, body),

  wilayas: () => get<Wilaya[]>('/wilayas/'),
  communes: (wilayaId: number) => get<Commune[]>(`/wilayas/${wilayaId}/communes/`),

  quote: (body: { items: { variant: number; quantity: number }[]; wilaya?: number | null; delivery_type?: string; coupon_code?: string }) =>
    post<QuoteResponse>('/orders/quote/', body),
  createOrder: (body: OrderCreate & { website?: string }) => post<Order>('/orders/', body),
  lookupOrder: (number: string, phone: string) => get<Order>(`/orders/${encodeURIComponent(number)}/`, { phone }),

  register: (body: { email: string; password: string; first_name?: string; last_name?: string; phone?: string }) =>
    post<AuthResponse>('/auth/register/', body),
  login: (body: { email: string; password: string }) => post<AuthResponse>('/auth/login/', body),
  logout: () => post('/auth/logout/'),
  me: () => get<User>('/auth/me/'),
  updateMe: (body: Partial<User>) => http.patch<User>('/auth/me/', body).then((r) => r.data),
  changePassword: (body: { current_password: string; new_password: string }) => post('/auth/password/', body),
  myOrders: () => get<Paginated<Order>>('/account/orders/'),
  addresses: () => get<Address[]>('/account/addresses/'),
  saveAddress: (body: AddressInput & { id?: number }) =>
    body.id
      ? http.patch<Address>(`/account/addresses/${body.id}/`, body).then((r) => r.data)
      : post<Address>('/account/addresses/', body),
  deleteAddress: (id: number) => http.delete(`/account/addresses/${id}/`),

  wishlist: () => get<ProductList[]>('/wishlist/'),
  wishlistAdd: (products: number[]) => post<{ products: number[] }>('/wishlist/', { products }),
  wishlistRemove: (productId: number) => http.delete(`/wishlist/${productId}/`),
}
