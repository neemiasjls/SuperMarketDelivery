import { BannerCarousel } from '@/components/home/BannerCarousel'
import { DepartmentGrid } from '@/components/home/DepartmentGrid'
import { ProductSection } from '@/components/home/ProductSection'
import { PromocoesDodia } from '@/components/home/PromocoesDodia'
import { banners } from '@/data/banners'
import { departments } from '@/data/departments'
import {
  getFeaturedProducts,
  getBestSellers,
  getOffers,
  getProductsByDepartment,
} from '@/data/products'

export default function HomePage() {
  const featured   = getFeaturedProducts()
  const bestSellers = getBestSellers()
  const offers     = getOffers()
  const hortifruti = getProductsByDepartment('hortifruti')
  const acougue    = getProductsByDepartment('acougue')
  const bebidas    = getProductsByDepartment('bebidas')
  const mercearia  = getProductsByDepartment('mercearia')

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-12">

      {/* Banner principal */}
      <BannerCarousel banners={banners} />

      {/* Departamentos */}
      <DepartmentGrid departments={departments} />

      {/* ───── PROMOÇÕES DO DIA ───── */}
      <PromocoesDodia />

      {/* Destaques */}
      <ProductSection
        title="Destaques"
        products={featured}
        viewAllHref="/produtos"
        viewAllCount={featured.length}
      />

      {/* Mais Vendidos */}
      <ProductSection
        title="Mais Vendidos"
        products={bestSellers}
        viewAllHref="/mais-vendidos"
        viewAllCount={bestSellers.length}
      />

      {/* Ofertas */}
      <ProductSection
        title="Ofertas da Semana"
        products={offers}
        viewAllHref="/ofertas"
        viewAllCount={offers.length}
      />

      {/* Açougue */}
      <ProductSection
        title="Açougue"
        products={acougue}
        viewAllHref="/departamentos/acougue"
        viewAllCount={acougue.length}
      />

      {/* Hortifruti */}
      <ProductSection
        title="Hortifruti"
        products={hortifruti}
        viewAllHref="/departamentos/hortifruti"
        viewAllCount={hortifruti.length}
      />

      {/* Bebidas */}
      <ProductSection
        title="Bebidas"
        products={bebidas}
        viewAllHref="/departamentos/bebidas"
        viewAllCount={bebidas.length}
      />

      {/* Mercearia */}
      <ProductSection
        title="Mercearia"
        products={mercearia}
        viewAllHref="/departamentos/mercearia"
        viewAllCount={mercearia.length}
      />

      {/* Sobre o Supermercado */}
      <section className="mt-6 bg-leaf-800 text-white rounded-3xl px-6 py-10 md:px-12 md:py-14" aria-labelledby="sobre-titulo">
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-10 md:gap-16 items-start">
          <div>
            <p className="text-yolk-300 font-medium mb-3">Desde 1995 em Vila Aurora</p>
            <h2 id="sobre-titulo" className="text-3xl md:text-4xl font-extrabold leading-tight max-w-[18ch]">
              Servindo bem, para servir sempre.
            </h2>
            <p className="mt-4 text-leaf-100/80 leading-relaxed max-w-[52ch]">
              Somos o mercado do bairro há mais de 25 anos. Agora você escolhe tudo por aqui
              e a gente separa, embala e entrega na sua porta, com o mesmo cuidado do balcão.
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
            {[
              { term: 'Endereço',   value: 'Av. das Palmeiras, 1200, Vila Aurora/SP' },
              { term: 'Horário',    value: 'Segunda a sábado, das 7h às 20h' },
              { term: 'Telefone',   value: '(00) 0000-0000' },
              { term: 'WhatsApp',   value: '(00) 00000-0000' },
            ].map(item => (
              <div key={item.term} className="border-t border-white/15 pt-3">
                <dt className="text-sm text-leaf-200">{item.term}</dt>
                <dd className="mt-1 font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

    </div>
  )
}
