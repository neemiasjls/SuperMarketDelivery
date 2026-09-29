import { Banner } from '@/types'

export const banners: Banner[] = [
  {
    id: '1',
    title: 'Ofertas da semana',
    subtitle: 'Arroz, feijão, café e o básico da despensa com preço de atacado.',
    image: 'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?w=1200&h=800&fit=crop',
    link: '/ofertas',
    bgColor: '#194a33',
    cta: 'Ver ofertas',
    highlight: { name: 'Arroz Tio João 5kg', price: 24.90, unit: 'un' },
  },
  {
    id: '2',
    title: 'Hortifruti que chegou hoje cedo',
    subtitle: 'Frutas, verduras e legumes escolhidos um a um.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&h=800&fit=crop',
    link: '/departamentos/hortifruti',
    bgColor: '#133827',
    cta: 'Ver hortifruti',
    highlight: { name: 'Banana prata', price: 4.99, unit: 'kg' },
  },
  {
    id: '3',
    title: 'Açougue com corte na hora',
    subtitle: 'Carnes selecionadas, cortadas do jeito que você pedir.',
    image: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=1200&h=800&fit=crop',
    link: '/departamentos/acougue',
    bgColor: '#6c2416',
    cta: 'Ver açougue',
    highlight: { name: 'Frango inteiro', price: 8.99, unit: 'kg' },
  },
  {
    id: '4',
    title: 'Fim de semana gelado',
    subtitle: 'Cervejas, refrigerantes e o carvão do churrasco.',
    image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=1200&h=800&fit=crop',
    link: '/departamentos/bebidas',
    bgColor: '#1f5c3f',
    cta: 'Ver bebidas',
    highlight: { name: 'Cerveja Brahma latão', price: 3.99, unit: 'un' },
  },
]
