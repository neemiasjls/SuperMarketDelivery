'use client'
import { use, useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, PackageX, RefreshCw } from 'lucide-react'
import type { Order } from '@/types'
import { api, ApiError } from '@/lib/api'
import { cn, formatCurrency } from '@/lib/utils'
import { PAYMENT_LABELS, PIX_DISCOUNT_PERCENT, formatDeliveryDate } from '@/lib/shop'
import { alertCls, formatDateTime, secondaryBtnCls } from '@/lib/checkout-forms'
import { LoginGate, PageLoading } from '@/components/account/LoginGate'
import { AddressText } from '@/components/account/AddressFields'
import { Dialog } from '@/components/account/Dialog'
import { StatusBadge, isActiveStatus } from '@/components/orders/StatusBadge'
import { OrderTimeline } from '@/components/orders/OrderTimeline'
import { PixPayment } from '@/components/orders/PixPayment'

const POLL_MS = 20_000

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return (
    <LoginGate title="Entre para ver este pedido" description="Os detalhes do pedido ficam na sua conta.">
      <OrderDetail id={decodeURIComponent(id)} />
    </LoginGate>
  )
}

function paymentStatusText(order: Order): string {
  if (order.paymentStatus === 'paid') return 'Pago'
  if (order.paymentStatus === 'refunded') return 'Estornado'
  if (order.status === 'cancelled') return 'Não cobrado'
  return order.paymentMethod === 'pix' ? 'Aguardando pagamento' : 'Pagar na entrega'
}

function OrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loadError, setLoadError] = useState<{ status: number; message: string } | null>(null)
  const [retrying, setRetrying] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [notice, setNotice] = useState('')
  const cancelLock = useRef(false)

  const load = useCallback(() => api.orders.get(id).then(
    ({ order: fresh }) => {
      setOrder(fresh)
      setLoadError(null)
      setRetrying(false)
    },
    (err: unknown) => {
      setLoadError(err instanceof ApiError
        ? { status: err.status, message: err.message }
        : { status: 0, message: 'Não foi possível carregar o pedido.' })
      setRetrying(false)
    },
  ), [id])

  useEffect(() => {
    void load()
  }, [load])

  // Atualiza enquanto o pedido anda; pausa com a aba oculta e para quando termina.
  const active = order ? isActiveStatus(order.status) : false
  useEffect(() => {
    if (!active) return
    let timer: ReturnType<typeof setInterval> | null = null
    const start = () => { if (!timer) timer = setInterval(() => void load(), POLL_MS) }
    const stop = () => { if (timer) { clearInterval(timer); timer = null } }
    const onVisibility = () => {
      if (document.hidden) stop()
      else { void load(); start() }
    }
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [active, load])

  async function cancel() {
    if (cancelLock.current || !order) return
    cancelLock.current = true
    setCancelling(true)
    setCancelError('')
    try {
      const { order: updated } = await api.orders.cancel(order.id)
      setOrder(updated)
      setConfirmCancel(false)
      setNotice('Pedido cancelado.')
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : 'Não foi possível cancelar. Tente de novo.')
      if (err instanceof ApiError && err.status === 409) void load()
    } finally {
      cancelLock.current = false
      setCancelling(false)
    }
  }

  if (!order) {
    if (loadError?.status === 404) {
      return (
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 text-gray-500 mb-4">
            <PackageX className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-ink mb-2">Pedido não encontrado</h1>
          <p className="text-gray-500 mb-6">Confira o código ou veja a lista com todos os seus pedidos.</p>
          <Link href="/meus-pedidos" className="inline-flex h-11 items-center px-5 rounded-xl bg-leaf-700 text-white font-semibold hover:bg-leaf-800 transition-colors">
            Ver meus pedidos
          </Link>
        </div>
      )
    }
    if (loadError) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <p role="alert" className={alertCls}>{loadError.message}</p>
          <button type="button" onClick={() => { setRetrying(true); void load() }} disabled={retrying}
            className={cn(secondaryBtnCls, 'mt-4')}>
            <RefreshCw className="w-4 h-4" /> Tentar de novo
          </button>
        </div>
      )
    }
    return <PageLoading label="Carregando pedido…" />
  }

  const canCancel = order.status === 'pending' || order.status === 'confirmed'
  const showPix = order.paymentMethod === 'pix' && order.status === 'pending' && order.paymentStatus === 'pending' && !!order.pix
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0)

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <Link href="/meus-pedidos" className="inline-flex items-center gap-1 h-8 text-sm text-leaf-700 hover:underline mb-3">
        <ChevronLeft className="w-4 h-4" /> Meus pedidos
      </Link>
      <div className="flex flex-wrap items-center gap-3 mb-1">
        <h1 className="text-3xl md:text-4xl font-extrabold text-ink">Pedido {order.id}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-sm text-gray-500 mb-6">Feito em {formatDateTime(order.createdAt)}</p>

      {notice && <p role="status" className="mb-5 rounded-xl bg-leaf-50 border border-leaf-100 px-4 py-3 text-sm text-leaf-800">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <div className="space-y-6">
          {showPix && (
            <PixPayment
              order={order}
              onUpdate={updated => { setOrder(updated); setNotice('Pagamento confirmado. Seu pedido já vai para a separação.') }}
              onRefresh={() => void load()}
            />
          )}

          <section aria-labelledby="itens-titulo" className="bg-white rounded-3xl border border-gray-200/70 p-5 sm:p-6">
            <h2 id="itens-titulo" className="text-lg font-bold text-ink mb-4">
              Itens <span className="text-gray-500 font-normal text-base">({itemCount})</span>
            </h2>
            <ul className="divide-y divide-gray-100">
              {order.items.map(item => (
                <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="relative w-14 h-14 flex-shrink-0 bg-gray-50 rounded-xl overflow-hidden">
                    {item.productImage && (
                      <Image src={item.productImage} alt="" fill sizes="56px" className="object-contain p-1.5 mix-blend-multiply" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="text-ink leading-snug">{item.productName}</p>
                    <p className="text-xs text-gray-500 tabular-nums">{item.quantity} × {formatCurrency(item.price)}/{item.unit}</p>
                  </div>
                  <span className="text-sm font-semibold text-ink tabular-nums">{formatCurrency(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 pt-4 border-t border-gray-100 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-gray-600"><dt>Subtotal</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
              {order.discount > 0 && (
                <div className="flex justify-between text-leaf-700">
                  <dt>{order.paymentMethod === 'pix' ? `Desconto Pix (${PIX_DISCOUNT_PERCENT}%)` : 'Desconto'}</dt>
                  <dd>−{formatCurrency(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <dt>Entrega</dt>
                <dd className={order.deliveryFee === 0 ? 'text-leaf-700 font-medium' : ''}>
                  {order.deliveryFee === 0 ? 'Grátis' : formatCurrency(order.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-gray-100 font-display font-bold text-ink">
                <dt className="text-base">Total</dt><dd className="text-2xl">{formatCurrency(order.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="space-y-6">
          <section aria-labelledby="andamento-titulo" className="bg-white rounded-3xl border border-gray-200/70 p-5">
            <h2 id="andamento-titulo" className="text-lg font-bold text-ink mb-4">Andamento</h2>
            <OrderTimeline order={order} />
            {active && <p className="mt-4 text-xs text-gray-500">Esta página se atualiza sozinha enquanto o pedido estiver em andamento.</p>}
          </section>

          <section aria-labelledby="entrega-titulo" className="bg-white rounded-3xl border border-gray-200/70 p-5 text-sm text-ink space-y-4">
            <h2 id="entrega-titulo" className="text-lg font-bold">Entrega e pagamento</h2>
            <div>
              <h3 className="text-xs font-medium text-gray-500 mb-1 font-sans">Quando</h3>
              <p>{formatDeliveryDate(order.deliveryDate)}, {order.deliveryTime}</p>
            </div>
            <div>
              <h3 className="text-xs font-medium text-gray-500 mb-1 font-sans">Endereço</h3>
              <p><AddressText address={order.address} /></p>
            </div>
            <div>
              <h3 className="text-xs font-medium text-gray-500 mb-1 font-sans">Pagamento</h3>
              <p>{PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
              {order.paymentMethod === 'cash' && (
                <p className="text-gray-500 tabular-nums">{order.changeFor ? `Troco para ${formatCurrency(order.changeFor)}` : 'Sem troco'}</p>
              )}
              <p className="text-gray-500">{paymentStatusText(order)}</p>
            </div>
            {order.notes && (
              <div>
                <h3 className="text-xs font-medium text-gray-500 mb-1 font-sans">Observações</h3>
                <p className="whitespace-pre-line break-words">{order.notes}</p>
              </div>
            )}
          </section>

          {canCancel && (
            <div className="text-center">
              <button type="button" onClick={() => { setCancelError(''); setConfirmCancel(true) }}
                className="h-11 px-5 rounded-xl border border-tomato-200 text-tomato-700 font-medium hover:bg-tomato-50 transition-colors focus:outline-none focus:ring-4 focus:ring-tomato-100">
                Cancelar pedido
              </button>
              <p className="mt-2 text-xs text-gray-500">Dá para cancelar até a loja começar a separar os produtos.</p>
            </div>
          )}
        </div>
      </div>

      {confirmCancel && (
        <Dialog
          title="Cancelar este pedido?"
          description={
            <p>
              O pedido {order.id} de {formatCurrency(order.total)} será cancelado e os produtos voltam para o estoque.
              {order.paymentStatus === 'paid' ? ' O valor pago será estornado.' : ''} Isso não pode ser desfeito.
            </p>
          }
          confirmLabel="Cancelar pedido"
          cancelLabel="Manter pedido"
          tone="danger"
          busy={cancelling}
          error={cancelError}
          onConfirm={cancel}
          onClose={() => setConfirmCancel(false)}
        />
      )}
    </div>
  )
}
