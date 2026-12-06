'use client'
import { X, Minus, Plus, ShoppingBag, Trash2, CheckCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore } from '@/store/cartStore'
import { formatCurrency } from '@/lib/utils'
import { useEffect } from 'react'
import { FREE_SHIPPING_THRESHOLD, MAX_QTY_PER_ITEM, estimateDeliveryFee } from '@/lib/shop'
import { useMounted } from '@/lib/checkout-forms'

export function CartSidebar() {
  const { items: storedItems, isOpen, closeCart, updateQuantity, removeItem, getSubtotal, getDiscount } = useCartStore()
  // O carrinho vem do localStorage: até montar, renderiza vazio como no servidor.
  const mounted = useMounted()
  const items = mounted ? storedItems : []

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeCart()
    }
    if (isOpen) document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen, closeCart])

  const subtotal = mounted ? getSubtotal() : 0
  const discount = mounted ? getDiscount() : 0
  // Estimativa: o valor que vale é o calculado pelo servidor ao criar o pedido.
  const shipping = estimateDeliveryFee(subtotal)
  const freeShippingRemaining = Math.max(0, Math.round((FREE_SHIPPING_THRESHOLD - subtotal) * 100) / 100)
  const total = subtotal + shipping

  return (
    <>
      {/* Overlay — fades in/out */}
      <div
        onClick={closeCart}
        aria-hidden
        className={`fixed inset-0 bg-leaf-900/40 z-50 backdrop-blur-[2px] transition-all duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />
      {/* Sidebar — slides in/out */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Seu carrinho"
        inert={!isOpen}
        className={`fixed right-0 top-0 h-full w-full max-w-md bg-paper z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-leaf-700" />
            <h2 className="text-lg font-bold text-ink">Seu carrinho</h2>
            {items.length > 0 && (
              <span className="bg-leaf-50 text-leaf-800 text-xs font-bold px-2 py-0.5 rounded-full tabular-nums">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <button onClick={closeCart}
            aria-label="Fechar carrinho"
            className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="grid place-items-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-1">
              <ShoppingBag className="w-7 h-7" />
            </span>
            <p className="text-lg font-semibold text-ink">Seu carrinho está vazio</p>
            <p className="text-gray-500 max-w-[28ch]">Que tal começar pelo encarte da semana? Tem arroz, café e hortifruti com desconto.</p>
            <Link href="/ofertas" onClick={closeCart}
              className="mt-2 h-11 inline-flex items-center px-5 rounded-xl bg-leaf-700 text-white font-semibold hover:bg-leaf-800 transition-colors">
              Ver ofertas
            </Link>
          </div>
        ) : (
          <>
            {/* Progresso frete grátis */}
            {freeShippingRemaining > 0 ? (
              <div className="px-5 py-3 bg-white border-b border-gray-200">
                <p className="text-sm text-gray-600">
                  Faltam <strong className="text-ink tabular-nums">{formatCurrency(freeShippingRemaining)}</strong> para a entrega grátis
                </p>
                <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={FREE_SHIPPING_THRESHOLD} aria-valuenow={Math.round(subtotal)} aria-label="Progresso para entrega grátis">
                  <div className="bg-leaf-700 h-1.5 rounded-full transition-all motion-reduce:transition-none"
                    style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
                </div>
              </div>
            ) : (
              <div className="px-5 py-3 bg-leaf-50 border-b border-leaf-100">
                <p className="flex items-center gap-1.5 text-sm text-leaf-800 font-semibold">
                  <CheckCircle className="w-4 h-4" /> Entrega grátis neste pedido
                </p>
              </div>
            )}

            {/* Itens */}
            <ul className="flex-1 overflow-y-auto p-3 space-y-2">
              {items.map(({ product, quantity }) => {
                const limit = Math.max(1, Math.min(MAX_QTY_PER_ITEM, product.stock))
                const atLimit = quantity >= limit
                return (
                <li key={product.id} className="flex gap-3 p-3 bg-white rounded-2xl border border-gray-200/70">
                  <div className="relative w-16 h-16 flex-shrink-0 bg-gray-50 rounded-xl overflow-hidden">
                    <Image src={product.image} alt="" fill sizes="64px" className="object-contain p-1.5 mix-blend-multiply" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-ink leading-snug line-clamp-2">{product.name}</p>
                      <button onClick={() => removeItem(product.id)}
                        aria-label={`Remover ${product.name}`}
                        className="-mt-1 -mr-1 w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-gray-400 hover:text-tomato-600 hover:bg-tomato-50 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 tabular-nums">{formatCurrency(product.price)}/{product.unit}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center bg-gray-100 rounded-xl p-0.5">
                        <button onClick={() => updateQuantity(product.id, quantity - 1)}
                          aria-label="Diminuir quantidade"
                          className="w-8 h-8 flex items-center justify-center text-gray-700 hover:bg-white rounded-lg transition-colors">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm font-bold text-ink min-w-[1.75rem] text-center tabular-nums">{quantity}</span>
                        <button onClick={() => updateQuantity(product.id, quantity + 1)}
                          disabled={atLimit}
                          aria-label="Aumentar quantidade"
                          className="w-8 h-8 flex items-center justify-center text-gray-700 hover:bg-white rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-ink tabular-nums">{formatCurrency(product.price * quantity)}</span>
                    </div>
                    {atLimit && product.stock <= MAX_QTY_PER_ITEM && (
                      <p className="mt-1.5 text-xs text-gray-500">
                        {product.stock === 1 ? 'Só 1 unidade disponível' : `Só ${product.stock} unidades disponíveis`}
                      </p>
                    )}
                  </div>
                </li>
                )
              })}
            </ul>

            {/* Resumo */}
            <div className="bg-white border-t border-gray-200 px-5 pt-4 pb-5 space-y-2 tabular-nums">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-leaf-700">
                  <span>Você economiza nas ofertas</span><span>{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-600">
                <span>Entrega</span>
                <span className={shipping === 0 ? 'text-leaf-700 font-medium' : ''}>
                  {shipping === 0 ? 'Grátis' : formatCurrency(shipping)}
                </span>
              </div>
              <div className="flex justify-between items-baseline font-display font-bold text-ink pt-3 border-t border-gray-100">
                <span className="text-base">Total estimado</span><span className="text-2xl">{formatCurrency(total)}</span>
              </div>

              <Link href="/checkout" onClick={closeCart}
                className="block w-full bg-leaf-700 hover:bg-leaf-800 text-white font-semibold text-center py-3.5 rounded-xl transition-colors mt-3">
                Finalizar compra
              </Link>
              <button onClick={closeCart}
                className="block w-full text-center text-sm text-gray-500 hover:text-gray-700 transition-colors py-2 min-h-8">
                Continuar comprando
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
