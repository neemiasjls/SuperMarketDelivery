// Leitura do catálogo no servidor (Server Components). No navegador, use `api` de lib/api.ts.
import type { Paged, Product, ProductQuery } from '@/types'
import { productQueryString } from '@/lib/query'

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:5002'
const REVALIDATE_SECONDS = 60

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BACKEND_URL}${path}`, { next: { revalidate: REVALIDATE_SECONDS } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Catálogo indisponível (HTTP ${res.status})`)
  return res.json() as Promise<T>
}

export async function fetchProducts(params: ProductQuery = {}): Promise<Paged<Product>> {
  const result = await get<Paged<Product>>(`/api/products${productQueryString(params)}`)
  return result ?? { data: [], total: 0, page: 1, limit: params.limit ?? 20, pages: 0 }
}

export async function fetchProduct(slug: string): Promise<{ product: Product; related: Product[] } | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null
  return get<{ product: Product; related: Product[] }>(`/api/products/${slug}`)
}
