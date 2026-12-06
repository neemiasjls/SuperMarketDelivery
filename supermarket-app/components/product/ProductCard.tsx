'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Plus, Minus, Check } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/store/cartStore'
import { useToastStore } from '@/store/toastStore'
import { cn, formatCurrency } from '@/lib/utils'
import { MAX_QTY_PER_ITEM } from '@/lib/shop'
import { useMounted } from '@/lib/catalog-mounted'
import { Price } from '@/components/ui/Price'

interface ProductCardProps {
  product: Product
  compact?: boolean
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const mounted = useMounted()
  const cartQty = useCartStore(s => s.items.find(i => i.product.id === product.id)?.quantity ?? 0)
  const qty = mounted ? cartQty : 0
  const addItem = useCartStore(s => s.addItem)
  const updateQuantity = useCartStore(s => s.updateQuantity)
  const addToast = useToastStore(s => s.addToast)
  const [imgError, setImgError] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const unavailable = product.stock <= 0
  const maxQty = Math.min(product.stock, MAX_QTY_PER_ITEM)
  const atLimit = qty >= maxQty

  function handleAdd(e: React.MouseEvent) {
    e.preventDefault()
    if (unavailable) return
    addItem(product)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 900)
    const label = product.name.length > 32 ? product.name.slice(0, 32) + '…' : product.name
    addToast(`${label} adicionado ao carrinho`)
  }
  function handleIncrease(e: React.MouseEvent) {
    e.preventDefault()
    if (atLimit) return
    // addItem também atualiza o produto guardado no carrinho (preço e estoque atuais).
    addItem(product)
  }
  function handleDecrease(e: React.MouseEvent) {
    e.preventDefault()
    updateQuantity(product.id, qty - 1)
  }

  return (
    <Link href={`/produto/${product.slug}`} className="group block h-full">
      <div className="bg-white rounded-2xl border border-gray-200/70 hover:border-leaf-300 transition-colors duration-200 overflow-hidden h-full flex flex-col">

        {/* Imagem */}
        <div className={cn('relative w-full bg-gray-50', compact ? 'h-36' : 'h-44')}>
          {unavailable ? (
            <span className="absolute top-2.5 left-2.5 z-10 bg-ink text-white text-xs font-semibold px-2 py-0.5 rounded-md">
              Indisponível
            </span>
          ) : product.isOffer && product.discountPercent ? (
            <span className="absolute top-2.5 left-2.5 z-10 bg-tomato-500 text-white text-xs font-bold px-2 py-0.5 rounded-md tabular-nums">
              −{product.discountPercent}%
            </span>
          ) : null}
          <Image
            src={imgError ? '/placeholder-product.svg' : product.image}
            alt={product.name}
            fill
            className={cn(
              'object-contain p-4 mix-blend-multiply motion-safe:group-hover:scale-[1.04] transition-transform duration-300',
              unavailable && 'opacity-50 grayscale',
            )}
            onError={() => setImgError(true)}
            sizes="(max-width: 768px) 50vw, 25vw"
          />
        </div>

        {/* Info */}
        <div className="p-3 flex flex-col flex-1">
          <p className="text-xs text-gray-500 mb-0.5">{product.brand}</p>
          <p className={cn('text-ink font-medium leading-snug flex-1 line-clamp-2', compact ? 'text-xs' : 'text-sm')}>
            {product.name}
          </p>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div className={cn(
              product.isOffer && !unavailable ? 'bg-yolk-300 text-leaf-900 rounded-lg px-2 pt-1 pb-1.5 -ml-0.5' : 'text-ink',
              unavailable && 'opacity-60',
            )}>
              {product.originalPrice && !unavailable && (
                <span className="block text-[11px] text-current/60 line-through tabular-nums mb-0.5">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
              <Price value={product.price} unit={product.unit} size={compact ? 'sm' : 'md'} />
            </div>

            {unavailable ? (
              <span className="text-xs text-gray-500 text-right leading-tight pb-1">Volta em breve</span>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={handleAdd}
                className={cn(
                  'w-9 h-9 flex-shrink-0 rounded-xl text-white flex items-center justify-center transition-colors duration-200',
                  justAdded ? 'bg-leaf-500' : 'bg-leaf-700 hover:bg-leaf-800',
                )}
                aria-label={`Adicionar ${product.name} ao carrinho`}
              >
                {justAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            ) : (
              <div className="flex items-center bg-leaf-700 rounded-xl p-0.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleDecrease}
                  className="w-8 h-8 rounded-lg text-white flex items-center justify-center hover:bg-leaf-800 transition-colors"
                  aria-label={`Diminuir quantidade de ${product.name}`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-white text-sm font-bold min-w-[1.25rem] text-center tabular-nums" aria-live="polite">{qty}</span>
                <button
                  type="button"
                  onClick={handleIncrease}
                  disabled={atLimit}
                  title={atLimit ? `Limite de ${maxQty} unidades` : undefined}
                  className="w-8 h-8 rounded-lg text-white flex items-center justify-center hover:bg-leaf-800 transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                  aria-label={atLimit ? `Limite de ${maxQty} unidades de ${product.name}` : `Aumentar quantidade de ${product.name}`}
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
