'use client'
import { AlertTriangle, X } from 'lucide-react'
import type { CartChanges } from '@/store/cartStore'

export function hasCartChanges(c: CartChanges | null): c is CartChanges {
  return !!c && (c.removed.length > 0 || c.reduced.length > 0 || c.priceChanged.length > 0)
}

const list = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`

// Avisa o que a conferência com a loja mudou no carrinho (preço, estoque, produto retirado).
export function CartChangesNotice({ changes, title, onClose }: {
  changes: CartChanges
  title: string
  onClose: () => void
}) {
  return (
    <div role="status" className="mb-5 flex gap-3 rounded-2xl border border-yolk-400 bg-yolk-100 p-4 text-sm text-ink">
      <AlertTriangle className="w-5 h-5 flex-shrink-0 text-yolk-600" aria-hidden />
      <div className="flex-1 space-y-1">
        <p className="font-semibold">{title}</p>
        {changes.removed.length > 0 && <p>Saíram do carrinho por falta na loja: {list(changes.removed)}.</p>}
        {changes.reduced.length > 0 && <p>Quantidade ajustada ao estoque disponível: {list(changes.reduced)}.</p>}
        {changes.priceChanged.length > 0 && <p>Preço atualizado: {list(changes.priceChanged)}.</p>}
      </div>
      <button type="button" onClick={onClose} aria-label="Fechar aviso"
        className="-m-1 w-8 h-8 flex-shrink-0 rounded-lg grid place-items-center text-gray-600 hover:bg-yolk-200">
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
