'use client'
import Image from 'next/image'
import type { CartItem, PaymentMethod } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { FREE_SHIPPING_THRESHOLD, PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import type { CheckoutTotals } from '@/lib/checkout-totals'

// Resumo lateral com os valores estimados; o servidor recalcula ao criar o pedido.
export function OrderSummary({ items, totals, method }: {
  items: CartItem[]
  totals: CheckoutTotals
  method: PaymentMethod | null
}) {
  const count = items.reduce((s, i) => s + i.quantity, 0)
  const missing = Math.max(0, Math.round((FREE_SHIPPING_THRESHOLD - totals.subtotal) * 100) / 100)
  return (
    <aside aria-labelledby="resumo-titulo" className="bg-white rounded-3xl border border-gray-200/70 p-5 lg:sticky lg:top-24">
      <h2 id="resumo-titulo" className="text-lg font-bold text-ink">Resumo do pedido</h2>
      <p className="text-sm text-gray-500 mb-4">{count} {count === 1 ? 'item' : 'itens'}</p>

      <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1 mb-4">
        {items.map(({ product, quantity }) => (
          <li key={product.id} className="flex items-center gap-3">
            <div className="relative w-11 h-11 flex-shrink-0 bg-gray-50 rounded-lg overflow-hidden">
              <Image src={product.image} alt="" fill sizes="44px" className="object-contain p-1 mix-blend-multiply" />
            </div>
            <p className="flex-1 min-w-0 text-sm text-ink leading-snug">
              <span className="line-clamp-2">{product.name}</span>
              <span className="text-xs text-gray-500 tabular-nums">{quantity} × {formatCurrency(product.price)}</span>
            </p>
            <span className="text-sm font-semibold text-ink tabular-nums">{formatCurrency(product.price * quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 text-sm tabular-nums border-t border-gray-100 pt-4">
        <div className="flex justify-between text-gray-600">
          <dt>Subtotal</dt><dd>{formatCurrency(totals.subtotal)}</dd>
        </div>
        {method === 'pix' && totals.discount > 0 && (
          <div className="flex justify-between text-leaf-700">
            <dt>Desconto Pix ({PIX_DISCOUNT_PERCENT}%)</dt><dd>−{formatCurrency(totals.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-gray-600">
          <dt>Entrega</dt>
          <dd className={totals.deliveryFee === 0 ? 'text-leaf-700 font-medium' : ''}>
            {totals.deliveryFee === 0 ? 'Grátis' : formatCurrency(totals.deliveryFee)}
          </dd>
        </div>
        <div className="flex justify-between items-baseline pt-3 border-t border-gray-100 font-display font-bold text-ink">
          <dt className="text-base">Total estimado</dt><dd className="text-2xl">{formatCurrency(totals.total)}</dd>
        </div>
      </dl>

      {missing > 0 && (
        <p className="mt-3 text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-2">
          Faltam <strong className="tabular-nums">{formatCurrency(missing)}</strong> em produtos para a entrega grátis.
        </p>
      )}
      {method !== 'pix' && (
        <p className="mt-3 text-xs text-gray-500">Pagando com Pix você ganha {PIX_DISCOUNT_PERCENT}% de desconto nos produtos.</p>
      )}
      <p className="mt-3 text-xs text-gray-500">Os valores finais são conferidos pela loja ao confirmar o pedido.</p>
    </aside>
  )
}
