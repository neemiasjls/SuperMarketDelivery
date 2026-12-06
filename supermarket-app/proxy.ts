import { NextRequest, NextResponse } from 'next/server'

const SESSION_COOKIES = ['__Host-va_session', 'va_session']

// Roda antes de cada página: define a Content Security Policy com um nonce novo
// por requisição (só scripts do próprio site executam) e barra o painel para
// quem não tem sessão. A permissão de administrador é conferida pela API.
// Quantos proxies confiáveis existem na frente do site (0 em desenvolvimento; 1 com um proxy HTTPS).
const FRONT_PROXIES = Math.max(0, Number(process.env.FRONT_PROXY_HOPS ?? 0) || 0)

// O visitante pode mandar um X-Forwarded-For inventado para se passar por outro IP e
// escapar do limite de tentativas. Só as entradas escritas por proxies confiáveis
// (as últimas da lista) seguem para a API; o resto é descartado.
function forwardToApi(request: NextRequest) {
  const headers = new Headers(request.headers)
  const chain = (headers.get('x-forwarded-for') ?? '').split(',').map(v => v.trim()).filter(Boolean)
  const trusted = FRONT_PROXIES > 0 ? chain.slice(-FRONT_PROXIES) : []
  if (trusted.length) headers.set('x-forwarded-for', trusted.join(', '))
  else headers.delete('x-forwarded-for')
  headers.delete('x-real-ip')
  headers.delete('forwarded')
  return NextResponse.next({ request: { headers } })
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) return forwardToApi(request)

  if (request.nextUrl.pathname.startsWith('/admin')) {
    const hasSession = SESSION_COOKIES.some(name => request.cookies.has(name))
    if (!hasSession) return NextResponse.redirect(new URL('/', request.url))
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const isDev = process.env.NODE_ENV === 'development'

  const csp = [
    "default-src 'self'",
    // Em desenvolvimento o React precisa de eval para depuração; em produção não.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    // Atributos style e estilos de fontes do Next são inline; não executam código.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com",
    "font-src 'self'",
    `connect-src 'self'${isDev ? ' ws: wss:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ')

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: [
    '/api/:path*',
    {
      // Páginas apenas: API, arquivos estáticos e pré-carregamentos ficam de fora.
      source: '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
