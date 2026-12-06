import type { MetadataRoute } from 'next'
import type { Product } from '@/types'
import { departments } from '@/data/departments'
import { fetchProducts } from '@/lib/catalog'

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:5175').replace(/\/+$/, '')
const MAX_PAGES = 50 // trava de segurança: até 5.000 produtos

// Regerado a cada hora (e na primeira visita depois disso).
export const revalidate = 3600

const STATIC_PATHS = [
  '/', '/produtos', '/ofertas', '/mais-vendidos', '/receitas',
  '/sobre', '/como-comprar', '/entrega', '/contato', '/privacidade', '/termos',
]

async function allProducts(): Promise<Product[]> {
  const first = await fetchProducts({ page: 1, limit: 100 })
  const products = [...first.data]
  for (let page = 2; page <= Math.min(first.pages, MAX_PAGES); page++) {
    const next = await fetchProducts({ page, limit: 100 })
    products.push(...next.data)
  }
  return products
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    ...STATIC_PATHS.map(path => ({ url: `${BASE_URL}${path === '/' ? '' : path}` })),
    ...departments.flatMap(dept => [
      { url: `${BASE_URL}/departamentos/${dept.slug}` },
      ...dept.categories.map(cat => ({ url: `${BASE_URL}/departamentos/${dept.slug}/${cat.slug}` })),
    ]),
  ]

  // Com o backend fora do ar o sitemap sai só com as páginas fixas, em vez de quebrar.
  let products: Product[] = []
  try {
    products = await allProducts()
  } catch (err) {
    console.error('sitemap: catálogo indisponível', err)
  }

  return [...fixed, ...products.map(p => ({ url: `${BASE_URL}/produto/${p.slug}` }))]
}
