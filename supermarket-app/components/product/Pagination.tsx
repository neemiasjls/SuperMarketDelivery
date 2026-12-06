import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  page: number
  pages: number
  // Monta o link de cada página mantendo os demais filtros.
  hrefFor: (page: number) => string
}

// Mostra a primeira, a última e as vizinhas da atual; o resto vira "…".
function visiblePages(page: number, pages: number): (number | 'gap')[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter(p => p >= 1 && p <= pages))
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

const itemBase = 'min-w-10 h-10 px-3 inline-flex items-center justify-center rounded-xl text-sm font-medium tabular-nums transition-colors'

export function Pagination({ page, pages, hrefFor }: PaginationProps) {
  if (pages <= 1) return null

  return (
    <nav aria-label="Páginas" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={cn(itemBase, 'gap-1 bg-white border border-gray-200 text-gray-700 hover:border-leaf-600 hover:text-leaf-800')}>
          <ChevronLeft className="w-4 h-4" aria-hidden /> Anterior
        </Link>
      ) : null}

      {visiblePages(page, pages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className="px-1 text-gray-400" aria-hidden>…</span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Página ${p}`}
            className={cn(
              itemBase,
              p === page
                ? 'bg-leaf-700 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-leaf-600 hover:text-leaf-800',
            )}
          >
            {p}
          </Link>
        ),
      )}

      {page < pages ? (
        <Link href={hrefFor(page + 1)} className={cn(itemBase, 'gap-1 bg-white border border-gray-200 text-gray-700 hover:border-leaf-600 hover:text-leaf-800')}>
          Próxima <ChevronRight className="w-4 h-4" aria-hidden />
        </Link>
      ) : null}
    </nav>
  )
}
