import { getBestSellers } from '@/data/products'
import { ProductCard } from '@/components/product/ProductCard'

export default function MaisVendidosPage() {
  const bestSellers = getBestSellers()

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-leaf-800 rounded-3xl px-6 py-8 md:px-10 md:py-10 mb-8 text-white">
        <h1 className="text-4xl md:text-5xl font-extrabold">Mais vendidos</h1>
        <p className="mt-2 text-lg text-leaf-100/80 max-w-[48ch]">
          Os {bestSellers.length} produtos que a vizinhança mais leva para casa.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {bestSellers.map(product => (
          <ProductCard key={product.id} product={product} compact />
        ))}
      </div>
    </div>
  )
}
