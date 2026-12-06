'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { RefreshCw } from 'lucide-react'

// No Next 16 a tela de erro recebe `retry` (busca de novo e re-renderiza o trecho).
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-tomato-50 text-tomato-600 mb-4">
        <RefreshCw className="w-6 h-6" aria-hidden />
      </div>
      <h1 className="text-3xl font-extrabold text-ink">Não conseguimos carregar esta página</h1>
      <p className="mt-2 text-gray-500">
        A loja pode estar com instabilidade. Seu carrinho continua guardado; tente de novo em instantes.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="h-11 px-5 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
        >
          Tentar de novo
        </button>
        <Link href="/" className="h-11 px-5 inline-flex items-center rounded-xl bg-white border border-gray-200 text-sm font-semibold text-ink hover:border-leaf-600 transition-colors">
          Voltar ao início
        </Link>
      </div>
    </div>
  )
}
