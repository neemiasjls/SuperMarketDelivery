import type { ProductQuery } from '@/types'

export function productQueryString(params: ProductQuery = {}): string {
  const qs = new URLSearchParams()
  if (params.q) qs.set('q', params.q.slice(0, 100))
  if (params.department) qs.set('department', params.department)
  if (params.category) qs.set('category', params.category)
  if (params.offer) qs.set('offer', 'true')
  if (params.bestseller) qs.set('bestseller', 'true')
  if (params.featured) qs.set('featured', 'true')
  if (params.ids?.length) qs.set('ids', params.ids.join(','))
  if (params.sort) qs.set('sort', params.sort)
  if (params.page) qs.set('page', String(params.page))
  if (params.limit) qs.set('limit', String(params.limit))
  const query = qs.toString()
  return query ? `?${query}` : ''
}
