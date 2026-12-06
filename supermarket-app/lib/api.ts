// Cliente da API para o navegador. As chamadas vão para /api no mesmo endereço do
// site (o Next repassa ao backend), então a sessão trafega em cookie httpOnly:
// nenhum token fica acessível ao JavaScript da página.
import type {
  Address, AddressInput, AdminOrder, AdminProduct, AdminStats, CreateOrderInput, DeliveryDay,
  Order, OrderStatus, Paged, Product, ProductQuery, User,
} from '@/types'
import { productQueryString } from '@/lib/query'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    // Erros por campo ({ email: 'E-mail inválido' }) e outros detalhes da resposta.
    public fields: Record<string, string> = {},
    public details: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

let onUnauthorized: (() => void) | null = null
// O authStore registra aqui o que fazer quando a sessão expira.
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = options.method ?? 'GET'
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        // Exigido pelo backend em toda alteração (proteção contra CSRF).
        'X-Requested-With': 'XMLHttpRequest',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Sem conexão com a loja. Confira sua internet e tente de novo.')
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const { error, fields, ...details } = data as { error?: string; fields?: Record<string, string> }
    if (res.status === 401 && !path.startsWith('/auth/login')) onUnauthorized?.()
    throw new ApiError(
      res.status,
      error ?? (res.status >= 500 ? 'A loja está com instabilidade. Tente de novo em instantes.' : 'Não foi possível concluir.'),
      fields ?? {},
      details,
    )
  }
  return res.json() as Promise<T>
}

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body })
const patch = <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body })
const del = <T>(path: string, body?: unknown) => request<T>(path, { method: 'DELETE', body })

function pagedQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') qs.set(key, String(value))
  }
  const query = qs.toString()
  return query ? `?${query}` : ''
}

export const api = {
  products: {
    list: (params?: ProductQuery) => request<Paged<Product>>(`/products${productQueryString(params)}`),
    get: (slug: string) => request<{ product: Product; related: Product[] }>(`/products/${slug}`),
  },

  auth: {
    // Nunca dá erro por falta de login: devolve user null.
    session: () => request<{ user: User | null; addresses: Address[] }>('/auth/session'),
    register: (body: { name: string; email: string; password: string; phone: string }) =>
      post<{ user: User }>('/auth/register', body),
    login: (body: { email: string; password: string }) => post<{ user: User }>('/auth/login', body),
    logout: () => post<{ message: string }>('/auth/logout'),
    updateProfile: (body: { name?: string; phone?: string }) => patch<{ user: User }>('/auth/me', body),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      post<{ message: string }>('/auth/password', body),
    deleteAccount: (password: string) => del<{ message: string }>('/auth/me', { password }),
    // Link direto para baixar os dados da conta (LGPD).
    exportUrl: '/api/auth/export',
  },

  addresses: {
    list: () => request<{ data: Address[] }>('/addresses'),
    create: (body: AddressInput) => post<{ address: Address }>('/addresses', body),
    update: (id: string, body: Partial<AddressInput>) => patch<{ address: Address }>(`/addresses/${id}`, body),
    remove: (id: string) => del<{ message: string }>(`/addresses/${id}`),
  },

  delivery: {
    slots: () => request<{ data: DeliveryDay[] }>('/delivery/slots'),
  },

  orders: {
    list: () => request<{ data: Order[] }>('/orders'),
    get: (id: string) => request<{ order: Order }>(`/orders/${encodeURIComponent(id)}`),
    create: (body: CreateOrderInput) => post<{ order: Order }>('/orders', body),
    cancel: (id: string) => patch<{ order: Order }>(`/orders/${encodeURIComponent(id)}/cancel`),
    // Só funciona com a loja em modo demonstração.
    simulatePix: (id: string) => post<{ order: Order }>(`/orders/${encodeURIComponent(id)}/pix/simulate`),
  },

  admin: {
    stats: () => request<AdminStats>('/admin/stats'),
    orders: {
      list: (params: { status?: OrderStatus | ''; q?: string; page?: number; limit?: number } = {}) =>
        request<Paged<AdminOrder>>(`/admin/orders${pagedQuery(params)}`),
      get: (id: string) => request<{ order: AdminOrder }>(`/admin/orders/${encodeURIComponent(id)}`),
      setStatus: (id: string, status: OrderStatus, note?: string) =>
        patch<{ order: AdminOrder }>(`/admin/orders/${encodeURIComponent(id)}/status`, { status, note }),
    },
    products: {
      list: (params: { status?: 'active' | 'inactive' | 'low-stock' | ''; q?: string; page?: number; limit?: number } = {}) =>
        request<Paged<AdminProduct>>(`/admin/products${pagedQuery(params)}`),
      get: (id: string) => request<{ product: AdminProduct }>(`/admin/products/${encodeURIComponent(id)}`),
      create: (body: AdminProductInput) => post<{ product: AdminProduct }>('/admin/products', body),
      update: (id: string, body: Partial<AdminProductInput>) =>
        patch<{ product: AdminProduct }>(`/admin/products/${encodeURIComponent(id)}`, body),
      // Retira da loja (não apaga o histórico).
      remove: (id: string) => del<{ message: string }>(`/admin/products/${encodeURIComponent(id)}`),
    },
  },
}

export interface AdminProductInput {
  slug: string
  name: string
  description: string
  price: number
  originalPrice?: number | null
  unit: string
  weight?: string | null
  image: string
  category: string
  categorySlug: string
  department: string
  departmentSlug: string
  isOffer: boolean
  isBestSeller: boolean
  isFeatured: boolean
  stock: number
  brand?: string | null
  tags: string[]
  active: boolean
}
