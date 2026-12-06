// Contratos da API (backend/src/lib/serialize.ts). Valores em reais.

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  price: number
  originalPrice?: number
  discountPercent?: number
  unit: string
  weight?: string
  image: string
  category: string
  categorySlug: string
  department: string
  departmentSlug: string
  isOffer: boolean
  isBestSeller: boolean
  isFeatured: boolean
  stock: number
  brand?: string
  tags: string[]
}

export interface AdminProduct extends Product {
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  slug: string
  name: string
  icon: string
  image?: string
  departmentSlug: string
}

export interface Department {
  id: string
  slug: string
  name: string
  icon: string
  categories: Category[]
}

export interface CartItem {
  product: Product
  quantity: number
}

export type Role = 'customer' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: Role
}

export interface Address {
  id: string
  label: string
  street: string
  number: string
  complement?: string | null
  neighborhood: string
  city: string
  state: string
  zipCode: string
  isDefault: boolean
}

export type AddressInput = Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean }

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'delivering'
  | 'delivered'
  | 'cancelled'

export type PaymentStatus = 'pending' | 'paid' | 'refunded'

// 'credit' e 'debit' só existem em pedidos antigos.
export type PaymentMethod = 'pix' | 'card_delivery' | 'cash' | 'voucher'

export interface OrderItem {
  id: string
  productId: string
  productName: string
  productImage: string
  price: number
  unit: string
  quantity: number
}

export interface OrderEvent {
  status: OrderStatus
  note: string | null
  createdAt: string
}

export interface Order {
  id: string
  status: OrderStatus
  paymentMethod: PaymentMethod | string
  paymentStatus: PaymentStatus
  subtotal: number
  discount: number
  deliveryFee: number
  total: number
  changeFor: number | null
  // Presente só enquanto o Pix aguarda pagamento.
  pix: { code: string; expiresAt: string } | null
  // 'AAAA-MM-DD' (pedidos antigos podem trazer texto livre, como "Hoje").
  deliveryDate: string
  deliveryTime: string
  address: Omit<Address, 'id' | 'isDefault'>
  notes: string | null
  createdAt: string
  updatedAt: string
  items: OrderItem[]
  events: OrderEvent[]
}

export interface AdminOrder extends Order {
  customer: User
  nextStatuses: OrderStatus[]
}

export interface CreateOrderInput {
  items: { productId: string; quantity: number }[]
  paymentMethod: PaymentMethod
  changeFor?: number | null
  deliveryDate: string
  deliveryWindow: string
  address: Omit<Address, 'id' | 'isDefault'>
  notes?: string | null
}

export interface DeliveryWindow {
  id: string
  label: string
  available: boolean
}

export interface DeliveryDay {
  date: string
  label: string
  windows: DeliveryWindow[]
}

export interface Paged<T> {
  data: T[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface AdminStats {
  today: { orders: number; revenue: number }
  week: { orders: number; revenue: number }
  byStatus: Record<OrderStatus, number>
  lowStock: AdminProduct[]
  products: number
  customers: number
}

export interface Banner {
  id: string
  title: string
  subtitle?: string
  image: string
  link: string
  bgColor: string
  cta?: string
  highlight?: { name: string; price: number; unit: string }
}

export type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'name-asc' | 'discount'

export interface ProductQuery {
  q?: string
  department?: string
  category?: string
  offer?: boolean
  bestseller?: boolean
  featured?: boolean
  ids?: string[]
  sort?: SortOption
  page?: number
  limit?: number
}
