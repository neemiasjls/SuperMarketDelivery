'use client'
import { useRef } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '@/types'
import { ProductCard } from '@/components/product/ProductCard'

interface ProductSectionProps {
  title: string
  products: Product[]
  viewAllHref?: string
  viewAllCount?: number
}

export function ProductSection({ title, products, viewAllHref, viewAllCount }: ProductSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  if (products.length === 0) return null

  function scroll(dir: 'left' | 'right') {
    if (!scrollRef.current) return
    const amount = 320
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollRef.current.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section className="py-7" aria-label={title}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-ink">{title}</h2>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-sm text-leaf-700 hover:text-leaf-900 font-semibold flex items-center gap-0.5 underline-offset-4 hover:underline"
          >
            Ver todos{viewAllCount ? ` (${viewAllCount})` : ''} <ChevronRight className="w-4 h-4" aria-hidden />
          </Link>
        )}
      </div>

      <div className="relative group">
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 rounded-full bg-white border border-gray-200 shadow-[0_8px_16px_-8px_rgba(19,56,39,0.3)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-50"
          aria-label={`${title}: anteriores`}
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 scroll-smooth"
          style={{ scrollbarWidth: 'none' }}
        >
          {products.map(product => (
            <div key={product.id} className="flex-shrink-0 w-[200px]">
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 rounded-full bg-white border border-gray-200 shadow-[0_8px_16px_-8px_rgba(19,56,39,0.3)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-50"
          aria-label={`${title}: próximos`}
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>
    </section>
  )
}
