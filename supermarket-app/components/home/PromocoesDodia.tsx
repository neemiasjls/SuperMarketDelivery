'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { Price } from '@/components/ui/Price'

interface PromoItem {
  name: string
  price: number
  unit: string
  originalPrice?: number
}

interface PromoCard {
  id: string
  label: string
  tag: string
  href: string
  itens: PromoItem[]
  validade: string
}

const promoCards: PromoCard[] = [
  {
    id: '1',
    label: 'Mercearia',
    tag: 'OFERTAS DA SEMANA',
    href: '/ofertas',
    validade: 'Válido enquanto durar o estoque',
    itens: [
      { name: 'Arroz Tipo 1 Pateko 5kg',    price: 14.95, unit: 'pct', originalPrice: 18.90 },
      { name: 'Feijão Carioca Cocineiro',    price: 8.49,  unit: 'pct', originalPrice: 10.99 },
      { name: 'Óleo de Soja Leve 900ml',     price: 6.79,  unit: 'un',  originalPrice: 8.49  },
      { name: 'Café Pó União 500g',          price: 24.89, unit: 'un',  originalPrice: 28.90 },
      { name: 'Leite Integral TP 1L',        price: 4.89,  unit: 'un',  originalPrice: 5.89  },
      { name: 'Farinha de Trigo Globo 1kg',  price: 3.99,  unit: 'un'  },
    ],
  },
  {
    id: '2',
    label: 'Açougue',
    tag: 'OFERTAS DO AÇOUGUE',
    href: '/departamentos/acougue',
    validade: 'Quantidades limitadas, qualidade garantida',
    itens: [
      { name: 'Costela Bovina',     price: 24.90, unit: 'kg' },
      { name: 'Bisteca de Segunda', price: 25.90, unit: 'kg' },
      { name: 'Músculo Bovino',     price: 31.90, unit: 'kg' },
      { name: 'Bisteca Suína',      price: 15.90, unit: 'kg' },
      { name: 'Linguiça da Casa',   price: 17.90, unit: 'kg' },
      { name: 'Coxinha da Asa',     price: 14.90, unit: 'kg' },
    ],
  },
  {
    id: '3',
    label: 'Hortifruti',
    tag: 'HORTIFRUTI',
    href: '/departamentos/hortifruti',
    validade: 'O melhor do campo para sua casa',
    itens: [
      { name: 'Banana Nanica',    price: 4.19, unit: 'kg' },
      { name: 'Maçã Gala Extra',  price: 6.99, unit: 'kg' },
      { name: 'Melância Pedaço',  price: 2.39, unit: 'kg' },
      { name: 'Mandioca 1kg',     price: 6.49, unit: 'kg' },
      { name: 'Abóbora Cabotia',  price: 3.39, unit: 'kg' },
      { name: 'Cebola Extra',     price: 4.99, unit: 'kg' },
    ],
  },
  {
    id: '4',
    label: 'Fim de Semana',
    tag: 'FIM DE SEMANA',
    href: '/ofertas',
    validade: 'Somente sexta, sábado e domingo',
    itens: [
      { name: 'Cerveja Skol Lata 350ml',       price: 3.99,  unit: 'un', originalPrice: 4.99  },
      { name: 'Refrigerante Turaíba 2L',        price: 3.99,  unit: 'un' },
      { name: 'Sabão Pó Brilhante 1kg',         price: 8.99,  unit: 'un', originalPrice: 10.99 },
      { name: 'Requeijão Líder 1,5kg',          price: 13.98, unit: 'un' },
      { name: 'Leite TP Itambé 1L',             price: 4.35,  unit: 'un' },
      { name: 'Achocolatado Chocolatto',         price: 7.89,  unit: 'un' },
    ],
  },
]

export function PromocoesDodia() {
  const [tab, setTab] = useState('1')
  const active = promoCards.find(c => c.id === tab)!

  return (
    <section className="py-7" aria-labelledby="encarte-titulo">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <h2 id="encarte-titulo" className="text-2xl font-bold text-ink">Encarte da semana</h2>

        {/* Abas */}
        <div role="tablist" aria-label="Seções do encarte" className="flex gap-1 p-1 bg-white border border-gray-200/70 rounded-xl overflow-x-auto scrollbar-hide">
          {promoCards.map(card => (
            <button
              key={card.id}
              role="tab"
              aria-selected={tab === card.id}
              onClick={() => setTab(card.id)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                tab === card.id
                  ? 'bg-leaf-700 text-white'
                  : 'text-gray-600 hover:text-leaf-800 hover:bg-leaf-50'
              }`}
            >
              {card.label}
            </button>
          ))}
        </div>
      </div>

      {/* Encarte */}
      <div role="tabpanel" className="bg-yolk-300 rounded-3xl p-3 md:p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 md:gap-3">
          {active.itens.map(item => (
            <div key={item.name} className="bg-white rounded-2xl p-3.5 flex flex-col justify-between min-h-[132px]">
              <p className="text-sm text-ink font-medium leading-snug">{item.name}</p>
              <div className="mt-3">
                {item.originalPrice && (
                  <p className="text-xs text-gray-500 line-through tabular-nums">
                    {formatCurrency(item.originalPrice)}
                  </p>
                )}
                <Price value={item.price} unit={item.unit} size="md" className="text-leaf-800" />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3">
          <p className="text-sm text-leaf-900/80">{active.validade}</p>
          <Link href={active.href}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-leaf-900 underline-offset-4 hover:underline">
            Ver tudo de {active.label.toLowerCase()} <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
