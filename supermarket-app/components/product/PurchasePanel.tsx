'use client'
import { Minus, Plus, ShoppingCart } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/store/cartStore'
import { useToastStore } from '@/store/toastStore'
import { formatCurrency } from '@/lib/utils'
import { MAX_QTY_PER_ITEM } from '@/lib/shop'
import { useMounted } from '@/lib/catalog-mounted'

interface PurchasePanelProps {
  product: Product
}

// Botão de compra da página de produto: respeita o estoque e o limite por item.
export function PurchasePanel({ product }: PurchasePanelProps) {
  const mounted = useMounted()
  const cartQty = useCartStore(s => s.items.find(i => i.product.id === product.id)?.quantity ?? 0)
  const addItem = useCartStore(s => s.addItem)
  const updateQuantity = useCartStore(s => s.updateQuantity)
  const addToast = useToastStore(s => s.addToast)

  const qty = mounted ? cartQty : 0
  const unavailable = product.stock <= 0
  const maxQty = Math.min(product.stock, MAX_QTY_PER_ITEM)
  const atLimit = qty >= maxQty

  function handleAdd() {
    addItem(product)
    const name = product.name.length > 32 ? product.name.slice(0, 32) + '…' : product.name
    addToast(`${name} adicionado ao carrinho`)
  }

  if (unavailable) {
    return (
      <div className="mb-5">
        <button
          type="button"
          disabled
          className="w-full flex items-center justify-center gap-2 bg-gray-200 text-gray-500 font-semibold py-3.5 rounded-xl cursor-not-allowed"
        >
          Indisponível no momento
        </button>
        <p className="mt-2 text-sm text-gray-500">
          Este produto acabou no estoque. Veja as opções da mesma prateleira logo abaixo.
        </p>
      </div>
    )
  }

  return (
    <div className="mb-5">
      {qty === 0 ? (
        <button
          type="button"
          onClick={handleAdd}
          className="w-full flex items-center justify-center gap-2 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold py-3.5 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
        >
          <ShoppingCart className="w-5 h-5" aria-hidden />
          Adicionar ao carrinho
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border-2 border-leaf-700 rounded-xl">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, qty - 1)}
              aria-label="Diminuir quantidade"
              className="w-11 h-11 flex items-center justify-center text-leaf-700 hover:bg-leaf-50 rounded-lg transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center font-bold text-ink tabular-nums" aria-live="polite">{qty}</span>
            <button
              type="button"
              onClick={() => addItem(product)}
              disabled={atLimit}
              aria-label="Aumentar quantidade"
              className="w-11 h-11 flex items-center justify-center text-leaf-700 hover:bg-leaf-50 rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <span className="text-lg font-bold text-ink tabular-nums">{formatCurrency(product.price * qty)} no carrinho</span>
        </div>
      )}
      {atLimit && qty > 0 && (
        <p className="mt-2 text-sm text-gray-500" role="status">
          {maxQty === product.stock
            ? `Você já tem no carrinho todas as ${maxQty} unidades em estoque.`
            : `Limite de ${maxQty} unidades por pedido.`}
        </p>
      )}
    </div>
  )
}
