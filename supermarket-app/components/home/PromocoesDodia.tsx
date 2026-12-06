'use client'
import { useId, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { Product } from '@/types'
import { cn, formatCurrency } from '@/lib/utils'
import { Price } from '@/components/ui/Price'

export interface EncarteSection {
  id: string
  label: string
  href: string
  linkLabel: string
  products: Product[]
}

interface PromocoesDodiaProps {
  sections: EncarteSection[]
}

// "Encarte da semana": produtos em oferta do catálogo, separados por seção.
export function PromocoesDodia({ sections }: PromocoesDodiaProps) {
  const visible = sections.filter(s => s.products.length > 0)
  const [tab, setTab] = useState(visible[0]?.id ?? '')
  const baseId = useId()

  if (visible.length === 0) return null
  const active = visible.find(s => s.id === tab) ?? visible[0]

  return (
    <section className="py-7" aria-labelledby="encarte-titulo">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <h2 id="encarte-titulo" className="text-2xl font-bold text-ink">Encarte da semana</h2>

        <div role="tablist" aria-label="Seções do encarte" className="flex gap-1 p-1 bg-white border border-gray-200/70 rounded-xl overflow-x-auto scrollbar-hide">
          {visible.map(section => (
            <button
              key={section.id}
              type="button"
              role="tab"
              id={`${baseId}-${section.id}-tab`}
              aria-controls={`${baseId}-panel`}
              aria-selected={active.id === section.id}
              onClick={() => setTab(section.id)}
              className={cn(
                'px-3.5 py-1.5 min-h-8 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                active.id === section.id ? 'bg-leaf-700 text-white' : 'text-gray-600 hover:text-leaf-800 hover:bg-leaf-50',
              )}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-${active.id}-tab`}
        className="bg-yolk-300 rounded-3xl p-3 md:p-4"
      >
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 md:gap-3">
          {active.products.map(product => (
            <li key={product.id}>
              <Link
                href={`/produto/${product.slug}`}
                className="h-full bg-white rounded-2xl p-3.5 flex flex-col justify-between min-h-[132px] border-2 border-transparent hover:border-leaf-700/30 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
              >
                <p className="text-sm text-ink font-medium leading-snug line-clamp-3">{product.name}</p>
                <div className="mt-3">
                  {product.originalPrice && (
                    <p className="text-xs text-gray-500 line-through tabular-nums">
                      {formatCurrency(product.originalPrice)}
                    </p>
                  )}
                  <Price value={product.price} unit={product.unit} size="md" className="text-leaf-800" />
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3">
          <p className="text-sm text-leaf-900/80">Preços válidos enquanto durar o estoque.</p>
          <Link
            href={active.href}
            className="inline-flex items-center gap-0.5 min-h-8 text-sm font-semibold text-leaf-900 underline-offset-4 hover:underline"
          >
            {active.linkLabel} <ChevronRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  )
}
