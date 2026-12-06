import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight, Truck, CalendarClock, RotateCcw } from 'lucide-react'
import { fetchProduct } from '@/lib/catalog'
import { formatCurrency } from '@/lib/utils'
import { DELIVERY_FEE, FREE_SHIPPING_THRESHOLD, PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import { Price } from '@/components/ui/Price'
import { ProductCard } from '@/components/product/ProductCard'
import { PurchasePanel } from '@/components/product/PurchasePanel'
import { ProductTabs } from '@/components/product/ProductTabs'

interface Props {
  params: Promise<{ slug: string }>
}

// generateMetadata e a página pedem o mesmo produto: uma consulta só por requisição.
const getProduct = cache(fetchProduct)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const result = await getProduct(slug)
  if (!result) return { title: 'Produto não encontrado | Supermercado Vila Aurora' }
  const { product } = result
  const description = product.description.length > 160
    ? product.description.slice(0, 157) + '…'
    : product.description
  return {
    title: `${product.name} | Supermercado Vila Aurora`,
    description,
    openGraph: {
      title: product.name,
      description,
      images: [{ url: product.image, alt: product.name }],
      type: 'website',
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const result = await getProduct(slug)
  if (!result) notFound()

  const { product, related } = result
  const inStock = product.stock > 0
  const showOffer = product.isOffer && inStock

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <nav aria-label="Você está em" className="flex items-center gap-1.5 text-xs text-gray-500 mb-6">
        <Link href="/" className="hover:text-leaf-700">Início</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <Link href={`/departamentos/${product.departmentSlug}`} className="hover:text-leaf-700">{product.department}</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <Link href={`/departamentos/${product.departmentSlug}/${product.categorySlug}`} className="hover:text-leaf-700">{product.category}</Link>
        <ChevronRight className="w-3 h-3" aria-hidden />
        <span className="text-gray-700 truncate max-w-48" aria-current="page">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 bg-white rounded-3xl p-4 md:p-6 border border-gray-200/70">
        {/* Imagem */}
        <div className="relative w-full h-72 md:h-[26rem] bg-gray-50 rounded-2xl overflow-hidden">
          {!inStock && (
            <span className="absolute top-4 left-4 z-10 bg-ink text-white text-sm font-semibold px-3 py-1 rounded-lg">
              Indisponível
            </span>
          )}
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className={inStock ? 'object-contain p-8 mix-blend-multiply' : 'object-contain p-8 mix-blend-multiply opacity-50 grayscale'}
            priority
          />
        </div>

        {/* Informações */}
        <div className="flex flex-col">
          {product.brand && <p className="text-sm text-gray-500 mb-1">{product.brand}</p>}
          <h1 className="text-3xl md:text-4xl font-bold text-ink mb-5 leading-tight">{product.name}</h1>

          {/* Preço */}
          <div className={`rounded-2xl p-5 mb-5 ${showOffer ? 'bg-yolk-300 text-leaf-900' : 'bg-white border border-gray-200/70 text-ink'}`}>
            {showOffer && product.originalPrice && (
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-current/60 line-through tabular-nums">{formatCurrency(product.originalPrice)}</span>
                {product.discountPercent ? (
                  <span className="text-xs bg-tomato-500 text-white px-2 py-0.5 rounded-md font-bold tabular-nums">
                    −{product.discountPercent}%
                  </span>
                ) : null}
              </div>
            )}
            <Price value={product.price} unit={product.unit} size="xl" />
            {showOffer && product.originalPrice && (
              <p className="text-sm font-semibold mt-2 tabular-nums">
                Economia de {formatCurrency(product.originalPrice - product.price)}
              </p>
            )}
            <p className="text-sm text-current/70 mt-1">
              Pagando com Pix, o pedido sai com {PIX_DISCOUNT_PERCENT}% de desconto.
            </p>
          </div>

          <PurchasePanel product={product} />

          {/* Estoque */}
          {inStock && (
            <p className={`flex items-center gap-1.5 text-sm mb-4 ${product.stock > 10 ? 'text-leaf-700' : 'text-tomato-600'}`}>
              <span aria-hidden className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${product.stock > 10 ? 'bg-leaf-700' : 'bg-tomato-500'}`} />
              {product.stock > 10
                ? 'Em estoque'
                : product.stock === 1 ? 'Última unidade em estoque' : `Últimas ${product.stock} unidades em estoque`}
            </p>
          )}

          {/* Entrega */}
          <ul className="space-y-2 border-t border-gray-100 pt-4">
            {[
              {
                icon: Truck,
                text: `Frete grátis em compras a partir de ${formatCurrency(FREE_SHIPPING_THRESHOLD)}; abaixo disso, ${formatCurrency(DELIVERY_FEE)}`,
              },
              { icon: CalendarClock, text: 'Você escolhe o dia e a faixa de horário da entrega' },
              { icon: RotateCcw, text: 'Troca garantida se o produto chegar avariado' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2 text-sm text-gray-600">
                <Icon className="w-4 h-4 text-leaf-700 flex-shrink-0" aria-hidden />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ProductTabs product={product} />

      {related.length > 0 && (
        <section className="mt-10" aria-labelledby="relacionados-titulo">
          <h2 id="relacionados-titulo" className="text-2xl font-bold text-ink mb-4">Da mesma prateleira</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {related.map(p => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
