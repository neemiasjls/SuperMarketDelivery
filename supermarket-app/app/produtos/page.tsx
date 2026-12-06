import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { fetchProducts } from '@/lib/catalog'
import { LISTING_PAGE_SIZE, listingHref, parseListingFilters, type ListingFilters } from '@/lib/catalog-url'
import { departments } from '@/data/departments'
import { ProductCard } from '@/components/product/ProductCard'
import { CatalogFilters } from '@/components/product/CatalogFilters'
import { Pagination } from '@/components/product/Pagination'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { busca } = parseListingFilters(await searchParams)
  return {
    title: busca ? `Busca por “${busca}” | Supermercado Vila Aurora` : 'Todos os produtos | Supermercado Vila Aurora',
    description: 'Hortifruti, açougue, mercearia, bebidas e muito mais com entrega em Vila Aurora.',
  }
}

async function loadPage(filters: ListingFilters) {
  const query = {
    q: filters.busca || undefined,
    department: filters.departamento || undefined,
    offer: filters.oferta || undefined,
    sort: filters.ordem,
    limit: LISTING_PAGE_SIZE,
  }
  const result = await fetchProducts({ ...query, page: filters.pagina })
  // Página além do fim (link antigo, filtro que encolheu a lista): mostra a última.
  if (result.data.length === 0 && result.pages > 0 && filters.pagina > result.pages) {
    return fetchProducts({ ...query, page: result.pages })
  }
  return result
}

export default async function ProdutosPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseListingFilters(await searchParams)
  const result = await loadPage(filters)
  const deptName = departments.find(d => d.slug === filters.departamento)?.name

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold text-ink">
          {filters.busca ? <>Resultados para &ldquo;{filters.busca}&rdquo;</> : 'Todos os produtos'}
        </h1>
        <p className="mt-1 text-gray-500" role="status">
          {result.total} {result.total === 1 ? 'produto' : 'produtos'}
          {deptName && <> em {deptName}</>}
          {filters.oferta && ' com desconto'}
        </p>
      </header>

      <CatalogFilters filters={filters}>
        {result.data.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-gray-200/70">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
              <Search className="w-6 h-6" aria-hidden />
            </div>
            <p className="text-lg font-semibold text-ink">Nada encontrado com esses filtros</p>
            <p className="mt-1 text-gray-500">Confira a grafia ou tente um termo mais simples, como &ldquo;arroz&rdquo;.</p>
            <Link href="/produtos" className="mt-5 inline-flex items-center h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
              Limpar filtros
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {result.data.map(product => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
            <Pagination
              page={result.page}
              pages={result.pages}
              hrefFor={page => listingHref({ ...filters, pagina: page })}
            />
          </>
        )}
      </CatalogFilters>
    </div>
  )
}
