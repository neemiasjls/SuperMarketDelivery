import type { Product } from '@/types'
import { BannerCarousel } from '@/components/home/BannerCarousel'
import { DepartmentGrid } from '@/components/home/DepartmentGrid'
import { ProductSection } from '@/components/home/ProductSection'
import { PromocoesDodia, type EncarteSection } from '@/components/home/PromocoesDodia'
import { banners, resolveBanners } from '@/data/banners'
import { departments } from '@/data/departments'
import { fetchProducts } from '@/lib/catalog'
import { STORE_HOURS } from '@/lib/shop'

const SECTION_SIZE = 12
const ENCARTE_SIZE = 6

function buildEncarte(offers: Product[]): EncarteSection[] {
  const inStock = offers.filter(p => p.stock > 0)
  const from = (...depts: string[]) => inStock.filter(p => depts.includes(p.departmentSlug)).slice(0, ENCARTE_SIZE)
  return [
    { id: 'mercearia', label: 'Mercearia', href: '/departamentos/mercearia', linkLabel: 'Ver tudo de mercearia', products: from('mercearia') },
    { id: 'acougue', label: 'Açougue', href: '/departamentos/acougue', linkLabel: 'Ver tudo do açougue', products: from('acougue') },
    { id: 'hortifruti', label: 'Hortifruti', href: '/departamentos/hortifruti', linkLabel: 'Ver tudo de hortifruti', products: from('hortifruti') },
    { id: 'bebidas', label: 'Bebidas e petiscos', href: '/ofertas', linkLabel: 'Ver todas as ofertas', products: from('bebidas', 'snacks') },
  ]
}

export default async function HomePage() {
  const [offers, featured, bestSellers, acougue, hortifruti, bebidas, mercearia] = await Promise.all([
    // Todas as ofertas de uma vez: alimentam o encarte, os banners e a seção de ofertas.
    fetchProducts({ offer: true, sort: 'discount', limit: 100 }),
    fetchProducts({ featured: true, limit: SECTION_SIZE }),
    fetchProducts({ bestseller: true, limit: SECTION_SIZE }),
    fetchProducts({ department: 'acougue', limit: SECTION_SIZE }),
    fetchProducts({ department: 'hortifruti', limit: SECTION_SIZE }),
    fetchProducts({ department: 'bebidas', limit: SECTION_SIZE }),
    fetchProducts({ department: 'mercearia', limit: SECTION_SIZE }),
  ])

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 pb-12">
      <BannerCarousel banners={resolveBanners(banners, offers.data)} />

      <DepartmentGrid departments={departments} />

      <PromocoesDodia sections={buildEncarte(offers.data)} />

      <ProductSection title="Destaques" products={featured.data} viewAllHref="/produtos" />
      <ProductSection title="Mais vendidos" products={bestSellers.data} viewAllHref="/mais-vendidos" viewAllCount={bestSellers.total} />
      <ProductSection title="Ofertas da semana" products={offers.data.slice(0, SECTION_SIZE)} viewAllHref="/ofertas" viewAllCount={offers.total} />
      <ProductSection title="Açougue" products={acougue.data} viewAllHref="/departamentos/acougue" viewAllCount={acougue.total} />
      <ProductSection title="Hortifruti" products={hortifruti.data} viewAllHref="/departamentos/hortifruti" viewAllCount={hortifruti.total} />
      <ProductSection title="Bebidas" products={bebidas.data} viewAllHref="/departamentos/bebidas" viewAllCount={bebidas.total} />
      <ProductSection title="Mercearia" products={mercearia.data} viewAllHref="/departamentos/mercearia" viewAllCount={mercearia.total} />

      {/* Sobre o supermercado */}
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
              { term: 'Endereço', value: 'Av. das Palmeiras, 1200, Vila Aurora/SP' },
              { term: 'Horário', value: STORE_HOURS },
              { term: 'Telefone', value: '(00) 0000-0000' },
              { term: 'WhatsApp', value: '(00) 00000-0000' },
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
