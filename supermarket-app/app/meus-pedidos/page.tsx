'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Package, RefreshCw } from 'lucide-react'
import type { Order } from '@/types'
import { api, ApiError } from '@/lib/api'
import { cn, formatCurrency } from '@/lib/utils'
import { PAYMENT_LABELS, formatDeliveryDate } from '@/lib/shop'
import { alertCls, formatDateTime, secondaryBtnCls } from '@/lib/checkout-forms'
import { LoginGate, PageLoading } from '@/components/account/LoginGate'
import { StatusBadge } from '@/components/orders/StatusBadge'

export default function MeusPedidosPage() {
  return (
    <LoginGate title="Entre para ver seus pedidos" description="Seus pedidos ficam guardados na sua conta.">
      <OrderList />
    </LoginGate>
  )
}

function OrderList() {
  // null = ainda carregando (o estado inicial já é "carregando"; nada de setState
  // síncrono dentro do effect).
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => api.orders.list().then(
    ({ data }) => {
      setOrders(data)
      setError('')
    },
    (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'Não foi possível carregar seus pedidos.')
    },
  ), [])

  useEffect(() => {
    void load()
  }, [load])

  if (error && !orders) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p role="alert" className={alertCls}>{error}</p>
        <button type="button" onClick={() => { setError(''); void load() }} className={cn(secondaryBtnCls, 'mt-4')}>
          <RefreshCw className="w-4 h-4" /> Tentar de novo
        </button>
      </div>
    )
  }
  if (!orders) return <PageLoading label="Carregando pedidos…" />

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-3xl md:text-4xl font-extrabold text-ink mb-6">Meus pedidos</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/70 px-6">
          <span className="inline-grid place-items-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
            <Package className="w-8 h-8" />
          </span>
          <p className="text-lg font-semibold text-ink">Você ainda não fez nenhum pedido</p>
          <p className="text-gray-500 mt-1 mb-6">Monte sua lista com as ofertas da semana e receba em casa no horário que escolher.</p>
          <Link href="/ofertas" className="inline-flex h-11 items-center px-5 rounded-xl bg-leaf-700 text-white font-semibold hover:bg-leaf-800 transition-colors">
            Ver ofertas da semana
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map(order => {
            const itemCount = order.items.reduce((s, i) => s + i.quantity, 0)
            return (
              <li key={order.id}>
                <Link href={`/meus-pedidos/${encodeURIComponent(order.id)}`}
                  className="group block bg-white rounded-2xl p-5 border border-gray-200/70 hover:border-leaf-300 transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div>
                      <p className="font-bold text-ink">Pedido {order.id}</p>
                      <p className="text-xs text-gray-500">Feito em {formatDateTime(order.createdAt)}</p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex items-end justify-between gap-3 text-sm">
                    <div className="text-gray-600 space-y-0.5">
                      <p>Entrega: {formatDeliveryDate(order.deliveryDate)}, {order.deliveryTime}</p>
                      <p>{itemCount} {itemCount === 1 ? 'item' : 'itens'}, {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
                    </div>
                    <span className="font-display text-lg font-bold text-ink tabular-nums">{formatCurrency(order.total)}</span>
                  </div>
                  {order.status === 'pending' && order.pix && (
                    <p className="mt-3 rounded-xl bg-yolk-100 px-3 py-2 text-sm text-ink">Pagamento Pix pendente: abra o pedido para pagar.</p>
                  )}
                  <span className="mt-3 flex items-center justify-end gap-0.5 text-sm font-medium text-leaf-700 group-hover:underline">
                    Ver detalhes <ChevronRight className="w-4 h-4" aria-hidden />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
