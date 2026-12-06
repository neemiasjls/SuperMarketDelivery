'use client'
import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { SlidersHorizontal, X, Search } from 'lucide-react'
import type { SortOption } from '@/types'
import { departments } from '@/data/departments'
import { cn } from '@/lib/utils'
import { SORT_OPTIONS, listingHref, type ListingFilters } from '@/lib/catalog-url'

interface CatalogFiltersProps {
  filters: ListingFilters
  // Resultado já renderizado no servidor para os filtros atuais.
  children: React.ReactNode
}

const SEARCH_DEBOUNCE_MS = 350

// Os filtros vivem na URL: cada mudança navega e o servidor devolve a lista filtrada.
export function CatalogFilters({ filters, children }: CatalogFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [search, setSearch] = useState(filters.busca)
  // Última busca que este componente mandou para a URL, para distinguir de uma
  // busca vinda de fora (o campo do cabeçalho), que deve substituir o texto.
  const [pushedSearch, setPushedSearch] = useState(filters.busca)
  const [prevBusca, setPrevBusca] = useState(filters.busca)
  if (filters.busca !== prevBusca) {
    setPrevBusca(filters.busca)
    if (filters.busca !== pushedSearch) {
      setSearch(filters.busca)
      setPushedSearch(filters.busca)
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  function navigate(next: Partial<ListingFilters>, mode: 'push' | 'replace' = 'push') {
    // Qualquer filtro novo volta para a primeira página.
    const href = listingHref({ ...filters, busca: search.trim(), pagina: 1, ...next }, pathname)
    startTransition(() => {
      if (mode === 'replace') router.replace(href, { scroll: false })
      else router.push(href, { scroll: false })
    })
  }

  function handleSearchChange(value: string) {
    setSearch(value)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const busca = value.trim().slice(0, 100)
      if (busca === filters.busca) return
      setPushedSearch(busca)
      navigate({ busca }, 'replace')
    }, SEARCH_DEBOUNCE_MS)
  }

  function clearFilters() {
    if (timer.current) clearTimeout(timer.current)
    setSearch('')
    setPushedSearch('')
    startTransition(() => router.push(pathname, { scroll: false }))
  }

  const hasFilters = Boolean(filters.busca || filters.departamento || filters.oferta || filters.ordem !== 'relevance')

  return (
    <div className="flex flex-col md:flex-row gap-6 md:gap-8">
      {/* Filtros */}
      <aside
        id="filtros-catalogo"
        aria-label="Filtros"
        className={cn('w-full md:w-56 flex-shrink-0', filtersOpen ? 'block' : 'hidden md:block')}
      >
        <div className="md:sticky md:top-32 space-y-6">
          <div>
            <h2 className="text-base font-bold text-ink mb-2">Departamento</h2>
            <ul className="space-y-0.5">
              {[{ slug: '', name: 'Todos' }, ...departments].map(d => {
                const active = filters.departamento === d.slug
                return (
                  <li key={d.slug || 'todos'}>
                    <button
                      type="button"
                      onClick={() => navigate({ departamento: d.slug })}
                      aria-pressed={active}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                        active ? 'bg-leaf-700 text-white font-medium' : 'text-gray-600 hover:bg-white hover:text-leaf-800',
                      )}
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
              checked={filters.oferta}
              onChange={e => navigate({ oferta: e.target.checked })}
              className="peer sr-only"
            />
            <span aria-hidden className="relative w-10 h-6 rounded-full bg-gray-300 peer-checked:bg-tomato-500 transition-colors after:absolute after:top-1 after:left-1 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-leaf-600 peer-focus-visible:ring-offset-2" />
          </label>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className="flex items-center gap-1.5 min-h-8 text-sm text-gray-600 hover:text-tomato-600 transition-colors">
              <X className="w-4 h-4" aria-hidden /> Limpar filtros
            </button>
          )}
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0">
        <div className="flex gap-2 mb-5">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden />
            <input
              type="search"
              aria-label="Filtrar produtos"
              value={search}
              onChange={e => handleSearchChange(e.target.value)}
              maxLength={100}
              placeholder="Filtrar nesta lista"
              className="w-full h-11 bg-white border border-gray-200 rounded-xl pl-10 pr-10 text-sm focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(v => !v)}
            aria-expanded={filtersOpen}
            aria-controls="filtros-catalogo"
            className="md:hidden flex items-center gap-2 h-11 bg-white border border-gray-200 rounded-xl px-4 text-sm text-gray-700"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden />
            Filtros
          </button>
          <label className="sr-only" htmlFor="ordenar">Ordenar por</label>
          <select
            id="ordenar"
            value={filters.ordem}
            onChange={e => navigate({ ordem: e.target.value as SortOption })}
            className="h-11 bg-white border border-gray-200 rounded-xl px-3 text-sm text-gray-700 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div aria-busy={isPending} className={cn('transition-opacity', isPending && 'opacity-60')}>
          {children}
        </div>
      </div>
    </div>
  )
}
