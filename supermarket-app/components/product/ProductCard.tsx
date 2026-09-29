'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Plus, Minus, Check } from 'lucide-react'
import { Product } from '@/types'
import { useCartStore } from '@/store/cartStore'
import { useToastStore } from '@/store/toastStore'
import { formatCurrency } from '@/lib/utils'
import { Price } from '@/components/ui/Price'
import { useState } from 'react'

interface ProductCardProps {
  product: Product
  compact?: boolean
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const { items, addItem, updateQuantity } = useCartStore()
  const addToast = useToastStore(s => s.addToast)
  const [imgError, setImgError] = useState(false)
  const [justAdded, setJustAdded] = useState(false)
  const cartItem = items.find(i => i.product.id === product.id)
  const qty = cartItem?.quantity ?? 0

  function handleAdd(e: React.MouseEvent) {
    e.preventDefault()
    addItem(product)
    // Brief visual feedback on the button
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 900)
    // Toast notification
    const label = product.name.length > 32
      ? product.name.slice(0, 32) + '…'
      : product.name
    addToast(`${label} adicionado!`)
  }
  function handleIncrease(e: React.MouseEvent) {
    e.preventDefault()
    updateQuantity(product.id, qty + 1)
  }
  function handleDecrease(e: React.MouseEvent) {
    e.preventDefault()
    updateQuantity(product.id, qty - 1)
  }

  return (
    <Link href={`/produto/${product.slug}`} className="group block h-full">
      <div className="bg-white rounded-2xl border border-gray-200/70 hover:border-leaf-300 transition-colors duration-200 overflow-hidden h-full flex flex-col">

        {/* Imagem */}
        <div className={`relative w-full bg-gray-50 ${compact ? 'h-36' : 'h-44'}`}>
          {product.isOffer && product.discountPercent && (
            <span className="absolute top-2.5 left-2.5 z-10 bg-tomato-500 text-white text-xs font-bold px-2 py-0.5 rounded-md tabular-nums">
              −{product.discountPercent}%
            </span>
          )}
          <Image
            src={imgError ? '/placeholder-product.svg' : product.image}
            alt={product.name}
            fill
            className="object-contain p-4 mix-blend-multiply group-hover:scale-[1.04] transition-transform duration-300"
            onError={() => setImgError(true)}
            sizes="(max-width: 768px) 50vw, 25vw"
          />
        </div>

        {/* Info */}
        <div className="p-3 flex flex-col flex-1">
          <p className="text-xs text-gray-500 mb-0.5">{product.brand}</p>
          <p className={`text-ink font-medium leading-snug flex-1 line-clamp-2 ${compact ? 'text-xs' : 'text-sm'}`}>
            {product.name}
          </p>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div className={product.isOffer ? 'bg-yolk-300 text-leaf-900 rounded-lg px-2 pt-1 pb-1.5 -ml-0.5' : 'text-ink'}>
              {product.originalPrice && (
                <span className="block text-[11px] text-current/60 line-through tabular-nums mb-0.5">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
              <Price value={product.price} unit={product.unit} size={compact ? 'sm' : 'md'} />
            </div>

            {qty === 0 ? (
              <button
                onClick={handleAdd}
                className={`w-9 h-9 flex-shrink-0 rounded-xl text-white flex items-center justify-center transition-colors duration-200 ${
                  justAdded ? 'bg-leaf-500' : 'bg-leaf-700 hover:bg-leaf-800'
                }`}
                aria-label={`Adicionar ${product.name} ao carrinho`}
              >
                {justAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            ) : (
              <div className="flex items-center bg-leaf-700 rounded-xl p-0.5 flex-shrink-0">
                <button
                  onClick={handleDecrease}
                  className="w-7 h-8 rounded-lg text-white flex items-center justify-center hover:bg-leaf-800 transition-colors"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-white text-sm font-bold min-w-[1.25rem] text-center tabular-nums" aria-live="polite">{qty}</span>
                <button
                  onClick={handleIncrease}
                  className="w-7 h-8 rounded-lg text-white flex items-center justify-center hover:bg-leaf-800 transition-colors"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </Link>
  )
}
