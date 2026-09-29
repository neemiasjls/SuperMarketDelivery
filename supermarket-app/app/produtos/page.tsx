'use client'
import { useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { products } from '@/data/products'
import { ProductCard } from '@/components/product/ProductCard'
import { SlidersHorizontal, X, Search } from 'lucide-react'
import { departments } from '@/data/departments'

function ProductsContent() {
  const searchParams = useSearchParams()
  const busca = searchParams.get('busca') ?? ''
  const deptParam = searchParams.get('departamento') ?? ''

  const [search, setSearch] = useState(busca)
  const [selectedDept, setSelectedDept] = useState(deptParam)
  const [onlyOffers, setOnlyOffers] = useState(false)
  const [sortBy, setSortBy] = useState('relevance')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filtered = useMemo(() => {
    let list = [...products]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some(t => t.includes(q))
      )
    }
    if (selectedDept) list = list.filter(p => p.departmentSlug === selectedDept)
    if (onlyOffers) list = list.filter(p => p.isOffer)
    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sortBy === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name))
    else if (sortBy === 'discount') list.sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
    return list
  }, [search, selectedDept, onlyOffers, sortBy])

  function clearFilters() {
    setSearch('')
    setSelectedDept('')
    setOnlyOffers(false)
    setSortBy('relevance')
  }

  const hasFilters = search || selectedDept || onlyOffers || sortBy !== 'relevance'

  const sortOptions = [
    { value: 'relevance',  label: 'Relevância' },
    { value: 'price-asc',  label: 'Menor preço' },
    { value: 'price-desc', label: 'Maior preço' },
    { value: 'discount',   label: 'Maior desconto' },
    { value: 'name-asc',   label: 'Nome, de A a Z' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold text-ink">
          {search ? <>Resultados para &ldquo;{search}&rdquo;</> : 'Todos os produtos'}
        </h1>
        <p className="mt-1 text-gray-500">
          {filtered.length} {filtered.length === 1 ? 'produto' : 'produtos'}
          {selectedDept && <> em {departments.find(d => d.slug === selectedDept)?.name}</>}
          {onlyOffers && ' com desconto'}
        </p>
      </header>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8">
        {/* Filtros */}
        <aside className={`w-full md:w-56 flex-shrink-0 ${filtersOpen ? 'block' : 'hidden md:block'}`}>
          <div className="md:sticky md:top-32 space-y-6">
            <div>
              <h2 className="text-base font-bold text-ink mb-2">Departamento</h2>
              <ul className="space-y-0.5">
                {[{ slug: '', name: 'Todos' }, ...departments].map(d => {
                  const active = selectedDept === d.slug
                  return (
                    <li key={d.slug || 'todos'}>
                      <button
                        onClick={() => setSelectedDept(d.slug)}
                        aria-pressed={active}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          active ? 'bg-leaf-700 text-white font-medium' : 'text-gray-600 hover:bg-white hover:text-leaf-800'
                        }`}
                      >
                        {d.name}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            <label className="flex items-center justify-between gap-3 bg-white border border-gray-200/70 rounded-xl px-3 py-3 cursor-pointer">
              <span className="text-sm font-medium text-ink">Só ofertas</span>
              <input
                type="checkbox"
                checked={onlyOffers}
                onChange={e => setOnlyOffers(e.target.checked)}
                className="peer sr-only"
              />
              <span aria-hidden className="relative w-10 h-6 rounded-full bg-gray-300 peer-checked:bg-tomato-500 transition-colors after:absolute after:top-1 after:left-1 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-leaf-600 peer-focus-visible:ring-offset-2" />
            </label>

            {hasFilters && (
              <button onClick={clearFilters} className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-tomato-600 transition-colors">
                <X className="w-4 h-4" /> Limpar filtros
              </button>
            )}
          </div>
        </aside>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0">
          <div className="flex gap-2 mb-5">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="search"
                aria-label="Filtrar produtos"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Filtrar nesta lista"
                className="w-full h-11 bg-white border border-gray-200 rounded-xl pl-10 pr-10 text-sm focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100"
              />
              {search && (
                <button onClick={() => setSearch('')} aria-label="Limpar busca" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => setFiltersOpen(v => !v)}
              aria-expanded={filtersOpen}
              className="md:hidden flex items-center gap-2 h-11 bg-white border border-gray-200 rounded-xl px-4 text-sm text-gray-700"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtros
            </button>
            <label className="sr-only" htmlFor="ordenar">Ordenar por</label>
            <select
              id="ordenar"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="h-11 bg-white border border-gray-200 rounded-xl px-3 text-sm text-gray-700 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100"
            >
              {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-gray-200/70">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
                <Search className="w-6 h-6" />
              </div>
              <p className="text-lg font-semibold text-ink">Nada encontrado com esses filtros</p>
              <p className="mt-1 text-gray-500">Confira a grafia ou tente um termo mais simples, como &ldquo;arroz&rdquo;.</p>
              <button onClick={clearFilters} className="mt-5 h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filtered.map(product => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ProdutosPage() {
  return (
    <Suspense>
      <ProductsContent />
    </Suspense>
  )
}
