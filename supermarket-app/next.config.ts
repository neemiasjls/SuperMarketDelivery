import type { NextConfig } from 'next'

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:5002'
const isProd = process.env.NODE_ENV === 'production'

const nextConfig: NextConfig = {
  // Gera um servidor enxuto para rodar em container.
  output: 'standalone',
  poweredByHeader: false,

  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },

  // O navegador fala só com o próprio site; o Next repassa /api ao backend.
  // Assim o cookie de sessão é do mesmo site e a API não fica exposta a outras origens.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }]
  },

  // A Content Security Policy fica em proxy.ts (precisa de um nonce por requisição).
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          ...(isProd
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
            : []),
        ],
      },
    ]
  },
}

export default nextConfig
