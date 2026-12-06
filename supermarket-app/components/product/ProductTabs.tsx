'use client'
import { useId, useState } from 'react'
import type { Product } from '@/types'
import { cn } from '@/lib/utils'

type Tab = 'descricao' | 'nutricional'

const LABELS: Record<Tab, string> = {
  descricao: 'Descrição',
  nutricional: 'Informação nutricional',
}

export function ProductTabs({ product }: { product: Product }) {
  const [active, setActive] = useState<Tab>('descricao')
  const baseId = useId()

  return (
    <div className="bg-white rounded-3xl p-6 border border-gray-200/70 mt-4">
      <div role="tablist" aria-label="Detalhes do produto" className="flex gap-6 border-b border-gray-200 mb-5">
        {(Object.keys(LABELS) as Tab[]).map(tab => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`${baseId}-${tab}-tab`}
            aria-controls={`${baseId}-${tab}-panel`}
            aria-selected={active === tab}
            onClick={() => setActive(tab)}
            className={cn(
              'pb-3 text-sm font-medium border-b-2 transition-colors',
              active === tab ? 'border-leaf-700 text-leaf-700' : 'border-transparent text-gray-500 hover:text-gray-700',
            )}
          >
            {LABELS[tab]}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${baseId}-${active}-panel`} aria-labelledby={`${baseId}-${active}-tab`}>
        {active === 'descricao' ? (
          <div className="text-gray-700">
            <p className="text-base leading-relaxed">{product.description}</p>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              {[
                { label: 'Categoria', value: product.category },
                { label: 'Departamento', value: product.department },
                { label: 'Marca', value: product.brand ?? 'Sem marca' },
                { label: 'Peso ou volume', value: product.weight ?? product.unit },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-3">
                  <dt className="text-xs text-gray-500 mb-0.5">{label}</dt>
                  <dd className="text-sm font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-6">
            A tabela nutricional está na embalagem do produto.
          </p>
        )}
      </div>
    </div>
  )
}
