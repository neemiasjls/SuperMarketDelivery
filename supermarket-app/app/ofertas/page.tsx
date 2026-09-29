import { getOffers } from '@/data/products'
import { ProductCard } from '@/components/product/ProductCard'

export default function OfertasPage() {
  const offers = getOffers()

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Hero */}
      <div className="bg-yolk-300 rounded-3xl px-6 py-8 md:px-10 md:py-10 mb-8 text-leaf-900">
        <h1 className="text-4xl md:text-5xl font-extrabold">Ofertas da semana</h1>
        <p className="mt-2 text-lg text-leaf-900/80 max-w-[48ch]">
          {offers.length} produtos com desconto até domingo ou enquanto durar o estoque.
        </p>
      </div>

      {/* Grid de ofertas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {offers.map(product => (
          <ProductCard key={product.id} product={product} compact />
        ))}
      </div>
    </div>
  )
}
