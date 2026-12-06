import Link from 'next/link'
import { Search } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
        <Search className="w-6 h-6" aria-hidden />
      </div>
      <h1 className="text-3xl font-extrabold text-ink">Não achamos esta página</h1>
      <p className="mt-2 text-gray-500">
        O endereço pode ter mudado ou o produto saiu da loja. Busque pelo nome no topo da página ou veja as ofertas.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/ofertas" className="h-11 px-5 inline-flex items-center rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors">
          Ver ofertas da semana
        </Link>
        <Link href="/" className="h-11 px-5 inline-flex items-center rounded-xl bg-white border border-gray-200 text-sm font-semibold text-ink hover:border-leaf-600 transition-colors">
          Voltar ao início
        </Link>
      </div>
    </div>
  )
}
