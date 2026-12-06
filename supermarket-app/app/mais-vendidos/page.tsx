import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchProducts } from '@/lib/catalog'
import { parsePage } from '@/lib/catalog-url'
import { ProductCard } from '@/components/product/ProductCard'
import { Pagination } from '@/components/product/Pagination'

const PAGE_SIZE = 30

export const metadata: Metadata = {
  title: 'Mais vendidos | Supermercado Vila Aurora',
  description: 'Os produtos que a vizinhança mais leva para casa no Supermercado Vila Aurora.',
}

export default async function MaisVendidosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const page = parsePage(await searchParams)
  const result = await fetchProducts({ bestseller: true, page, limit: PAGE_SIZE })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-leaf-800 rounded-3xl px-6 py-8 md:px-10 md:py-10 mb-8 text-white">
        <h1 className="text-4xl md:text-5xl font-extrabold">Mais vendidos</h1>
        <p className="mt-2 text-lg text-leaf-100/80 max-w-[48ch]">
          Os produtos que a vizinhança mais leva para casa.
        </p>
      </div>

      {result.data.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/70">
          <p className="text-lg font-semibold text-ink">A lista de mais vendidos está sendo atualizada</p>
          <p className="mt-1 text-gray-500">Enquanto isso, confira todos os produtos.</p>
          <Link href="/produtos" className="mt-5 inline-flex items-center h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
            Ver todos os produtos
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {result.data.map(product => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
          <Pagination page={result.page} pages={result.pages} hrefFor={p => (p > 1 ? `/mais-vendidos?pagina=${p}` : '/mais-vendidos')} />
        </>
      )}
    </div>
  )
}
