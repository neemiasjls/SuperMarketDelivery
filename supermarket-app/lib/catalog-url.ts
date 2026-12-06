// Filtros da listagem /produtos guardados na URL (?busca=&departamento=&oferta=1&ordem=&pagina=).
// Servem tanto para a página no servidor quanto para os filtros no navegador.
import type { SortOption } from '@/types'
import { departments } from '@/data/departments'

export interface ListingFilters {
  busca: string
  departamento: string
  oferta: boolean
  ordem: SortOption
  pagina: number
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'relevance', label: 'Relevância' },
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'discount', label: 'Maior desconto' },
  { value: 'name-asc', label: 'Nome, de A a Z' },
]

export const LISTING_PAGE_SIZE = 24

type RawParams = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? ''
}

// Valores fora do esperado são ignorados, para a URL nunca quebrar a página.
export function parseListingFilters(raw: RawParams): ListingFilters {
  const busca = first(raw.busca).trim().slice(0, 100)
  const dept = first(raw.departamento)
  const ordem = first(raw.ordem)
  const pagina = Number.parseInt(first(raw.pagina), 10)
  return {
    busca,
    departamento: departments.some(d => d.slug === dept) ? dept : '',
    oferta: first(raw.oferta) === '1',
    ordem: SORT_OPTIONS.some(o => o.value === ordem) ? (ordem as SortOption) : 'relevance',
    pagina: Number.isFinite(pagina) && pagina >= 1 && pagina <= 10_000 ? pagina : 1,
  }
}

export function listingHref(filters: Partial<ListingFilters>, pathname = '/produtos'): string {
  const qs = new URLSearchParams()
  if (filters.busca) qs.set('busca', filters.busca)
  if (filters.departamento) qs.set('departamento', filters.departamento)
  if (filters.oferta) qs.set('oferta', '1')
  if (filters.ordem && filters.ordem !== 'relevance') qs.set('ordem', filters.ordem)
  if (filters.pagina && filters.pagina > 1) qs.set('pagina', String(filters.pagina))
  const query = qs.toString()
  return query ? `${pathname}?${query}` : pathname
}

// Para páginas que só paginam (departamento, ofertas...).
export function parsePage(raw: RawParams): number {
  return parseListingFilters({ pagina: raw.pagina }).pagina
}
