/** Friendly aliases over the types generated from the Django OpenAPI schema (npm run gen:api). */
import type { components } from './schema'

type Schemas = components['schemas']

/** DRF always returns every serializer field, so response types drop `?` (null stays). */
type DeepReq<T> = T extends (infer U)[]
  ? DeepReq<U>[]
  : T extends object
    ? { [K in keyof T]-?: DeepReq<Exclude<T[K], undefined>> }
    : T
type S = { [K in keyof Schemas]: DeepReq<Schemas[K]> }

export type ProductList = S['ProductList']
export type ProductDetail = S['ProductDetail']
export type ProductNeighbor = S['ProductNeighbor']
export type ProductImage = S['ProductImage']
export type Category = S['Category']
export type CategoryMini = S['CategoryMini']
export type Color = S['Color']
export type Size = S['Size']
export type Wilaya = S['Wilaya']
export type Commune = S['Commune']
export type Order = S['Order']
export type OrderItem = S['OrderItem']
export type OrderCreate = Schemas['OrderCreateRequest']
export type QuoteResponse = S['QuoteResponse']
export type Review = S['Review']
export type ReviewSummary = S['ReviewSummary']
export type SiteContent = S['SiteContent']
export type SiteSettings = S['SiteSettings']
export type User = S['User']
export type Address = S['Address']
export type AddressInput = Schemas['AddressRequest']
export type AuthResponse = S['AuthResponse']
export type SearchSuggestion = S['SearchSuggestion']

// Dashboard
export type AdminOrder = S['AdminOrder']
export type AdminProduct = S['AdminProduct']
export type AdminVariant = S['AdminVariant']
export type AdminImage = S['AdminImage']
export type AdminCategory = S['AdminCategory']
export type AdminColor = S['AdminColor']
export type AdminSize = S['AdminSize']
export type AdminWilaya = S['AdminWilaya']
export type AdminCoupon = S['AdminCoupon']
export type AdminReview = S['AdminReview']
export type AdminClaim = S['AdminClaim']
export type AdminMessage = S['AdminMessage']
export type AdminSlide = S['AdminSlide']
export type AdminFAQ = S['AdminFAQ']
export type AdminSettings = S['AdminSettings']
export type AdminCustomer = S['AdminCustomer']

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'returned' | 'cancelled'
export type DeliveryType = 'home' | 'desk'

export type Variant = ProductDetail['variants'][number]
export type ColorOption = S['Color']

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface DashboardStats {
  orders_today: number
  pending_orders: number
  revenue_30d: number
  delivered_revenue_30d: number
  orders_30d: number
  customers: number
  low_stock_variants: number
  open_claims: number
  pending_reviews: number
  unread_messages: number
  status_counts: Partial<Record<OrderStatus, number>>
  daily: { date: string; orders: number; revenue: number }[]
  top_products: { product_id: number | null; product_name: string; units: number; revenue: number }[]
}
