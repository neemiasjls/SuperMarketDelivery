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
  params: Promise<{ slug: string; category: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function findCategory(slug: string, category: string) {
  const dept = departments.find(d => d.slug === slug)
  const cat = dept?.categories.find(c => c.slug === category)
  return dept && cat ? { dept, cat } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, category } = await params
  const found = findCategory(slug, category)
  if (!found) return { title: 'Categoria não encontrada | Supermercado Vila Aurora' }
  return {
    title: `${found.cat.name} em ${found.dept.name} | Supermercado Vila Aurora`,
    description: `${found.cat.name} com entrega em Vila Aurora.`,
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug, category } = await params
  const found = findCategory(slug, category)
  if (!found) notFound()
  const { dept, cat } = found

  const page = parsePage(await searchParams)
  const result = await fetchProducts({ department: slug, category, page, limit: PAGE_SIZE })
  const base = `/departamentos/${slug}/${category}`

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <nav aria-label="Você está em" className="flex items-center gap-1.5 text-xs text-gray-500 mb-5">
        <Link href="/" className="hover:text-leaf-700">Início</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <Link href={`/departamentos/${slug}`} className="hover:text-leaf-700">{dept.name}</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <span className="text-gray-700" aria-current="page">{cat.name}</span>
      </nav>

      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-leaf-50 text-leaf-700 flex-shrink-0">
          <DepartmentIcon slug={dept.slug} className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-ink">{cat.name}</h1>
          <p className="text-sm text-gray-500">
            {result.total} {result.total === 1 ? 'produto disponível' : 'produtos disponíveis'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <Link
          href={`/departamentos/${slug}`}
          className="bg-white border border-gray-200 text-gray-600 text-sm px-4 py-2 rounded-full font-medium hover:border-leaf-700/40 hover:text-leaf-700 transition-colors"
        >
          Todos
        </Link>
        {dept.categories.map(c => (
          <Link
            key={c.id}
            href={`/departamentos/${slug}/${c.slug}`}
            aria-current={c.slug === category ? 'page' : undefined}
            className={c.slug === category
              ? 'bg-leaf-700 text-white text-sm px-4 py-2 rounded-full font-medium'
              : 'bg-white border border-gray-200 text-gray-600 text-sm px-4 py-2 rounded-full font-medium hover:border-leaf-700/40 hover:text-leaf-700 transition-colors'}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {result.data.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-200/70">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
            <DepartmentIcon slug={dept.slug} className="w-8 h-8" />
          </div>
          <p className="text-lg font-semibold text-ink">Ainda não há produtos nesta categoria</p>
          <p className="mt-1 text-gray-500">Veja o que já chegou nas outras prateleiras de {dept.name.toLowerCase()}.</p>
          <Link href={`/departamentos/${slug}`} className="mt-5 inline-flex items-center h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
            Ver tudo de {dept.name.toLowerCase()}
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {result.data.map(product => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
          <Pagination page={result.page} pages={result.pages} hrefFor={p => (p > 1 ? `${base}?pagina=${p}` : base)} />
        </>
      )}
    </div>
  )
}
