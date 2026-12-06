import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { departments } from '@/data/departments'
import { fetchProducts } from '@/lib/catalog'
import { parsePage } from '@/lib/catalog-url'
import { ProductCard } from '@/components/product/ProductCard'
import { Pagination } from '@/components/product/Pagination'
import { DepartmentIcon } from '@/components/icons/DepartmentIcon'

const PAGE_SIZE = 30

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const dept = departments.find(d => d.slug === slug)
  if (!dept) return { title: 'Departamento não encontrado | Supermercado Vila Aurora' }
  return {
    title: `${dept.name} | Supermercado Vila Aurora`,
    description: `${dept.name} com entrega em Vila Aurora: ${dept.categories.map(c => c.name.toLowerCase()).join(', ')}.`,
  }
}

export default async function DepartmentPage({ params, searchParams }: Props) {
  const { slug } = await params
  const dept = departments.find(d => d.slug === slug)
  if (!dept) notFound()

  const page = parsePage(await searchParams)
  const result = await fetchProducts({ department: slug, page, limit: PAGE_SIZE })

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <nav aria-label="Você está em" className="flex items-center gap-1.5 text-xs text-gray-500 mb-5">
        <Link href="/" className="hover:text-leaf-700">Início</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <span className="text-gray-700" aria-current="page">{dept.name}</span>
      </nav>

      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-leaf-50 text-leaf-700 flex-shrink-0">
          <DepartmentIcon slug={dept.slug} className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-ink">{dept.name}</h1>
          <p className="text-sm text-gray-500">
            {result.total} {result.total === 1 ? 'produto disponível' : 'produtos disponíveis'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <span aria-current="page" className="bg-leaf-700 text-white text-sm px-4 py-2 rounded-full font-medium">
          Todos
        </span>
        {dept.categories.map(cat => (
          <Link
            key={cat.id}
            href={`/departamentos/${slug}/${cat.slug}`}
            className="bg-white border border-gray-200 text-gray-600 text-sm px-4 py-2 rounded-full font-medium hover:border-leaf-700/40 hover:text-leaf-700 transition-colors"
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {result.data.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-200/70">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
            <DepartmentIcon slug={dept.slug} className="w-8 h-8" />
          </div>
          <p className="text-lg font-semibold text-ink">Ainda não há produtos em {dept.name.toLowerCase()}</p>
          <p className="mt-1 text-gray-500">Enquanto isso, veja as ofertas da semana.</p>
          <Link href="/ofertas" className="mt-5 inline-flex items-center h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
            Ver ofertas
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {result.data.map(product => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
          <Pagination
            page={result.page}
            pages={result.pages}
            hrefFor={p => (p > 1 ? `/departamentos/${slug}?pagina=${p}` : `/departamentos/${slug}`)}
          />
        </>
      )}
    </div>
  )
}
