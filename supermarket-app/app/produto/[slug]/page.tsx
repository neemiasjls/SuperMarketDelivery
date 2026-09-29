'use client'
import { use } from 'react'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Minus, Plus, ShoppingCart, ChevronRight, Truck, Shield, RotateCcw } from 'lucide-react'
import { getProductBySlug, products } from '@/data/products'
import { useCartStore } from '@/store/cartStore'
import { useToastStore } from '@/store/toastStore'
import { formatCurrency } from '@/lib/utils'
import { Price } from '@/components/ui/Price'
import { ProductCard } from '@/components/product/ProductCard'
import { useState } from 'react'

interface Props {
  params: Promise<{ slug: string }>
}

export default function ProductPage({ params }: Props) {
  const { slug } = use(params)
  const product = getProductBySlug(slug)

  if (!product) notFound()

  const { items, addItem, updateQuantity } = useCartStore()
  const addToast = useToastStore(s => s.addToast)
  const cartItem = items.find(i => i.product.id === product.id)
  const qty = cartItem?.quantity ?? 0
  const [selectedImg, setSelectedImg] = useState(0)
  const [activeTab, setActiveTab] = useState<'descricao' | 'nutricional'>('descricao')

  function handleAdd() {
    // product is guaranteed non-null here (notFound() called above if falsy)
    addItem(product!)
    const name = product!.name
    addToast(`${name.length > 32 ? name.slice(0, 32) + '…' : name} adicionado!`)
  }

  const images = product.images?.length ? product.images : [product.image]

  const related = products
    .filter(p => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 6)

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-6">
        <Link href="/" className="hover:text-leaf-700">Início</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href={`/departamentos/${product.departmentSlug}`} className="hover:text-leaf-700">{product.department}</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href={`/departamentos/${product.departmentSlug}/${product.categorySlug}`} className="hover:text-leaf-700">{product.category}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-700 truncate max-w-48">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 bg-white rounded-3xl p-4 md:p-6 border border-gray-200/70">
        {/* Imagens */}
        <div>
          <div className="relative w-full h-72 md:h-[26rem] bg-gray-50 rounded-2xl overflow-hidden">
            <Image
              src={images[selectedImg]}
              alt={product.name}
              fill
              className="object-contain p-8 mix-blend-multiply"
              priority
            />
          </div>
          {images.length > 1 && (
          <div className="flex gap-2 mt-3">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelectedImg(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-pressed={selectedImg === i}
                className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-colors ${selectedImg === i ? 'border-leaf-700' : 'border-gray-200 hover:border-leaf-300'}`}
              >
                <div className="relative w-full h-full bg-gray-50">
                  <Image src={img} alt="" fill className="object-contain p-1" />
                </div>
              </button>
            ))}
          </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          {product.brand && (
            <p className="text-sm text-gray-500 mb-1">{product.brand}</p>
          )}
          <h1 className="text-3xl md:text-4xl font-bold text-ink mb-5 leading-tight">{product.name}</h1>


          {/* Preço */}
          <div className={`rounded-2xl p-5 mb-5 ${product.isOffer ? 'bg-yolk-300 text-leaf-900' : 'bg-white border border-gray-200/70 text-ink'}`}>
            {product.originalPrice && (
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-current/60 line-through tabular-nums">{formatCurrency(product.originalPrice)}</span>
                <span className="text-xs bg-tomato-500 text-white px-2 py-0.5 rounded-md font-bold tabular-nums">
                  −{product.discountPercent}%
                </span>
              </div>
            )}
            <Price value={product.price} unit={product.unit} size="xl" />
            {product.originalPrice && (
              <p className="text-sm font-semibold mt-2">
                Economia de {formatCurrency(product.originalPrice - product.price)}
              </p>
            )}
            <p className="text-sm text-current/70 mt-1">
              ou 3x de {formatCurrency(product.price / 3)} sem juros no cartão
            </p>
          </div>

          {/* Quantidade e carrinho */}
          <div className="flex items-center gap-3 mb-5">
            {qty === 0 ? (
              <button
                onClick={handleAdd}
                className="flex-1 flex items-center justify-center gap-2 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold py-3.5 rounded-xl transition-colors"
              >
                <ShoppingCart className="w-5 h-5" />
                Adicionar ao carrinho
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex items-center border-2 border-leaf-700 rounded-xl">
                  <button
                    onClick={() => updateQuantity(product.id, qty - 1)}
                    aria-label="Diminuir quantidade"
                    className="w-11 h-11 flex items-center justify-center text-leaf-700 hover:bg-leaf-50 rounded-lg transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-bold text-ink tabular-nums" aria-live="polite">{qty}</span>
                  <button
                    onClick={() => updateQuantity(product.id, qty + 1)}
                    aria-label="Aumentar quantidade"
                    className="w-11 h-11 flex items-center justify-center text-leaf-700 hover:bg-leaf-50 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-lg font-bold text-ink tabular-nums">{formatCurrency(product.price * qty)} no carrinho</span>
              </div>
            )}
          </div>

          {/* Estoque */}
          <p className={`flex items-center gap-1.5 text-sm mb-4 ${product.stock > 10 ? 'text-leaf-700' : product.stock > 0 ? 'text-amber-600' : 'text-tomato-600'}`}>
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${product.stock > 10 ? 'bg-leaf-700' : product.stock > 0 ? 'bg-amber-500' : 'bg-tomato-500'}`} />
            {product.stock > 10 ? 'Em estoque' : product.stock > 0 ? `Apenas ${product.stock} restantes` : 'Sem estoque'}
          </p>

          {/* Info entrega */}
          <div className="space-y-2 border-t border-gray-100 pt-4">
            {[
              { icon: <Truck className="w-4 h-4 text-leaf-700" />, text: 'Entrega em 2-4 horas ou agende' },
              { icon: <Shield className="w-4 h-4 text-leaf-700" />, text: 'Compra 100% segura e protegida' },
              { icon: <RotateCcw className="w-4 h-4 text-leaf-700" />, text: 'Troca garantida em caso de avaria' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                {item.icon}
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs descrição / nutricional */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200/70 mt-4">
        <div role="tablist" className="flex gap-6 border-b border-gray-200 mb-5">
          {(['descricao', 'nutricional'] as const).map(tab => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-leaf-700 text-leaf-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'descricao' ? 'Descrição' : 'Informação nutricional'}
            </button>
          ))}
        </div>
        {activeTab === 'descricao' ? (
          <div className="prose prose-sm max-w-none text-gray-700">
            <p className="text-base">{product.description}</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {[
                { label: 'Categoria', value: product.category },
                { label: 'Departamento', value: product.department },
                { label: 'Marca', value: product.brand ?? 'Sem marca' },
                { label: 'Peso/Volume', value: product.weight ?? product.unit },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                  <p className="text-sm font-medium text-ink">{value}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-500 text-center py-6">
            <p>Informações nutricionais disponíveis na embalagem do produto.</p>
          </div>
        )}
      </div>

      {/* Produtos relacionados */}
      {related.length > 0 && (
        <div className="mt-10">
          <h2 className="text-2xl font-bold text-ink mb-4">Da mesma prateleira</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {related.map(p => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
