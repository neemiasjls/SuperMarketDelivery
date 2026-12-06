import type { MetadataRoute } from 'next'

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:5175').replace(/\/+$/, '')

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Áreas da conta, do pedido e do painel não têm o que indexar.
      disallow: ['/admin', '/checkout', '/minha-conta', '/meus-pedidos', '/api'],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
