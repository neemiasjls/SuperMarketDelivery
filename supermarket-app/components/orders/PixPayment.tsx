'use client'
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Check, Info, Loader2 } from 'lucide-react'
import type { Order } from '@/types'
import { api, ApiError } from '@/lib/api'
import { cn, formatCurrency } from '@/lib/utils'
import { alertCls, primaryBtnCls, secondaryBtnCls } from '@/lib/checkout-forms'

// Segundos até o horário indicado; null até o primeiro tique no navegador (evita
// ler o relógio durante a renderização).
function useSecondsLeft(target: string): number | null {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [])
  if (now === null) return null
  const end = new Date(target).getTime()
  return Number.isNaN(end) ? 0 : Math.max(0, Math.floor((end - now) / 1000))
}

const pad = (n: number) => String(n).padStart(2, '0')

export function PixPayment({ order, onUpdate, onRefresh }: {
  order: Order
  onUpdate: (order: Order) => void
  onRefresh: () => void
}) {
  const pix = order.pix
  const code = pix?.code ?? ''
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const sending = useRef(false)
  const secondsLeft = useSecondsLeft(pix?.expiresAt ?? '')
  const expired = secondsLeft === 0

  useEffect(() => {
    if (!code) return
    let alive = true
    QRCode.toDataURL(code, { margin: 1, width: 232, errorCorrectionLevel: 'M' })
      .then(url => { if (alive) setQr(url) })
      .catch(() => { if (alive) setQr('') })
    return () => { alive = false }
  }, [code])

  if (!pix) return null

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setCopyFailed(false)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopyFailed(true)
    }
  }

  async function simulate() {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const { order: updated } = await api.orders.simulatePix(order.id)
      onUpdate(updated)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('A simulação de pagamento não está disponível nesta loja no momento.')
      } else if (err instanceof ApiError && err.status === 409) {
        setError(err.message)
        onRefresh()
      } else {
        setError(err instanceof ApiError ? err.message : 'Não foi possível simular o pagamento. Tente de novo.')
      }
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="pix-titulo" className="bg-white rounded-3xl border-2 border-leaf-600 p-5 sm:p-6">
      <h2 id="pix-titulo" className="text-xl font-bold text-ink">Pague com Pix para confirmar o pedido</h2>
      <p className="text-sm text-gray-600 mt-1">
        Valor: <strong className="tabular-nums text-ink">{formatCurrency(order.total)}</strong>
      </p>

      <p className="mt-4 flex gap-2.5 rounded-2xl bg-yolk-100 border border-yolk-300 px-4 py-3 text-sm text-ink">
        <Info className="w-5 h-5 flex-shrink-0 text-yolk-600" aria-hidden />
        <span>
          <strong>Isto é uma demonstração.</strong> O código abaixo não é um Pix de verdade e não movimenta
          dinheiro. Não tente pagá-lo no aplicativo do banco: use o botão &quot;Simular pagamento&quot;.
        </span>
      </p>

      {expired ? (
        <p role="status" className={cn(alertCls, 'mt-5')}>
          O prazo para pagar este Pix terminou e o pedido será cancelado pela loja. Para comprar esses
          produtos, faça um novo pedido.
        </p>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] items-start">
          <div className="mx-auto w-[232px] h-[232px] rounded-2xl border border-gray-200 bg-white grid place-items-center overflow-hidden">
            {qr ? (
              // QR gerado no navegador como data URL; next/image não otimiza esse tipo de origem.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} width={232} height={232} alt="QR Code do Pix de demonstração" />
            ) : (
              <Loader2 className="w-6 h-6 text-gray-400 animate-spin motion-reduce:animate-none" aria-label="Gerando QR Code" />
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm text-gray-600" role="timer" aria-live="off">
              Tempo para pagar:{' '}
              <strong className="text-ink tabular-nums text-base">
                {secondsLeft === null ? '--:--' : `${pad(Math.floor(secondsLeft / 60))}:${pad(secondsLeft % 60)}`}
              </strong>
            </p>

            <label htmlFor="pix-copia-cola" className="block text-sm font-medium text-gray-700 mt-4 mb-1.5">Pix copia e cola</label>
            <textarea id="pix-copia-cola" readOnly value={code} rows={3}
              onFocus={e => e.currentTarget.select()}
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-mono text-gray-700 break-all resize-none focus:outline-none focus:ring-4 focus:ring-leaf-100" />
            <button type="button" onClick={copy} className={cn(secondaryBtnCls, 'mt-2 w-full sm:w-auto')}>
              {copied ? <Check className="w-4 h-4 text-leaf-700" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Código copiado' : 'Copiar código'}
            </button>
            <p role="status" className="sr-only">{copied ? 'Código Pix copiado' : ''}</p>
            {copyFailed && (
              <p className="mt-2 text-xs text-gray-600">Não deu para copiar automaticamente. Selecione o código acima e copie.</p>
            )}

            <div className="mt-5 pt-5 border-t border-gray-100">
              <button type="button" onClick={simulate} disabled={busy} className={cn(primaryBtnCls, 'w-full sm:w-auto')}>
                {busy && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
                {busy ? 'Confirmando…' : 'Simular pagamento'}
              </button>
              <p className="mt-2 text-xs text-gray-500">Na loja real, a confirmação chegaria sozinha depois do pagamento.</p>
            </div>
          </div>
        </div>
      )}

      {error && <p role="alert" className={cn(alertCls, 'mt-4')}>{error}</p>}
    </section>
  )
}
