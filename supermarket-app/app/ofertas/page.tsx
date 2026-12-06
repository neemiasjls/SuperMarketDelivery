import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchProducts } from '@/lib/catalog'
import { parsePage } from '@/lib/catalog-url'
import { ProductCard } from '@/components/product/ProductCard'
import { Pagination } from '@/components/product/Pagination'

const PAGE_SIZE = 30

export const metadata: Metadata = {
  title: 'Ofertas da semana | Supermercado Vila Aurora',
  description: 'Produtos com desconto no Supermercado Vila Aurora, enquanto durar o estoque.',
}

export default async function OfertasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const page = parsePage(await searchParams)
  const result = await fetchProducts({ offer: true, sort: 'discount', page, limit: PAGE_SIZE })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-yolk-300 rounded-3xl px-6 py-8 md:px-10 md:py-10 mb-8 text-leaf-900">
        <h1 className="text-4xl md:text-5xl font-extrabold">Ofertas da semana</h1>
        <p className="mt-2 text-lg text-leaf-900/80 max-w-[48ch]">
          {result.total > 0
            ? `${result.total} ${result.total === 1 ? 'produto' : 'produtos'} com desconto enquanto durar o estoque.`
            : 'As ofertas desta semana acabaram. Novas ofertas entram em breve.'}
        </p>
      </div>

      {result.data.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/70">
          <p className="text-lg font-semibold text-ink">Nenhuma oferta no momento</p>
          <p className="mt-1 text-gray-500">Enquanto isso, veja o que a vizinhança mais leva.</p>
          <Link href="/mais-vendidos" className="mt-5 inline-flex items-center h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
            Ver mais vendidos
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {result.data.map(product => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
          <Pagination page={result.page} pages={result.pages} hrefFor={p => (p > 1 ? `/ofertas?pagina=${p}` : '/ofertas')} />
        </>
      )}
    </div>
  )
}
