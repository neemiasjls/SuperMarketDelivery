import type { Banner, Product } from '@/types'

// O preço da etiqueta do banner vem do produto real (highlightSlug), nunca escrito aqui.
export interface BannerConfig extends Omit<Banner, 'highlight'> {
  highlightSlug?: string
}

export const banners: BannerConfig[] = [
  {
    id: '1',
    title: 'Ofertas da semana',
    subtitle: 'Arroz, feijão, café e o básico da despensa com preço de atacado.',
    image: 'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?w=1200&h=800&fit=crop',
    link: '/ofertas',
    bgColor: '#194a33',
    cta: 'Ver ofertas',
    highlightSlug: 'arroz-tio-joao-5kg',
  },
  {
    id: '2',
    title: 'Hortifruti que chegou hoje cedo',
    subtitle: 'Frutas, verduras e legumes escolhidos um a um.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&h=800&fit=crop',
    link: '/departamentos/hortifruti',
    bgColor: '#133827',
    cta: 'Ver hortifruti',
    highlightSlug: 'banana-prata-kg',
  },
  {
    id: '3',
    title: 'Açougue com corte na hora',
    subtitle: 'Carnes selecionadas, cortadas do jeito que você pedir.',
    image: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=1200&h=800&fit=crop',
    link: '/departamentos/acougue',
    bgColor: '#6c2416',
    cta: 'Ver açougue',
    highlightSlug: 'frango-inteiro-kg',
  },
  {
    id: '4',
    title: 'Fim de semana gelado',
    subtitle: 'Cervejas, refrigerantes e o carvão do churrasco.',
    image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=1200&h=800&fit=crop',
    link: '/departamentos/bebidas',
    bgColor: '#1f5c3f',
    cta: 'Ver bebidas',
    highlightSlug: 'cerveja-brahma-lata-350ml',
  },
]

// Liga cada banner ao preço atual do produto em destaque. Se o produto saiu da
// oferta ou acabou, o banner aparece sem etiqueta em vez de mostrar preço velho.
export function resolveBanners(configs: BannerConfig[], offers: Product[]): Banner[] {
  const bySlug = new Map(offers.map(p => [p.slug, p]))
  return configs.map(({ highlightSlug, ...banner }) => {
    const product = highlightSlug ? bySlug.get(highlightSlug) : undefined
    return product && product.stock > 0
      ? { ...banner, highlight: { name: product.name, price: product.price, unit: product.unit } }
      : banner
  })
}
