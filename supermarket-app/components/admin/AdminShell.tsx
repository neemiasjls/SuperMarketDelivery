'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { LoadingBlock } from './ui'

const NAV = [
  { href: '/admin', label: 'Resumo', exact: true },
  { href: '/admin/pedidos', label: 'Pedidos', exact: false },
  { href: '/admin/produtos', label: 'Produtos', exact: false },
]

// A proteção de verdade está na API (papel conferido a cada chamada) e no proxy.ts.
// Aqui só se evita mostrar o painel a quem não é administrador: enquanto a sessão
// não foi consultada nada é renderizado, e quem não é admin vê um "não encontrado"
// comum da loja, sem indício de que o painel existe.
export function AdminShell({ children }: { children: React.ReactNode }) {
  const ready = useAuthStore(s => s.ready)
  const user = useAuthStore(s => s.user)
  const pathname = usePathname()

  if (!ready) return <LoadingBlock />
  if (user?.role !== 'admin') return <NotFoundView />

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <nav aria-label="Painel da loja" className="mb-6 border-b border-gray-200 overflow-x-auto">
        <ul className="flex gap-1 min-w-max">
          {NAV.map(item => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center min-h-10 px-4 -mb-px border-b-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100 rounded-t-lg',
                    active ? 'border-leaf-700 text-leaf-800' : 'border-transparent text-gray-500 hover:text-ink',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      {children}
    </div>
  )
}

function NotFoundView() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="font-display text-6xl font-extrabold text-leaf-700 tabular-nums">404</p>
      <h1 className="font-display mt-3 text-2xl font-extrabold text-ink">Página não encontrada</h1>
      <p className="mt-2 text-sm text-gray-500">O endereço pode ter mudado ou não existe mais.</p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center justify-center min-h-10 px-6 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100"
      >
        Voltar para a loja
      </Link>
    </div>
  )
}
