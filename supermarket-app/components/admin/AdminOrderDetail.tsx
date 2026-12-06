'use client'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { ORDER_STATUS_LABELS, PAYMENT_LABELS, formatDeliveryDate } from '@/lib/shop'
import { cn, formatCurrency } from '@/lib/utils'
import { useToastStore } from '@/store/toastStore'
import type { AdminOrder, OrderStatus, PaymentStatus } from '@/types'
import { useAdminQuery } from './hooks'
import { PAYMENT_STATUS_LABELS, STATUS_ACTION_LABELS, errorMessage, formatDateTime } from './format'
import {
  ErrorBlock, LoadingBlock, RefreshButton, StaleNotice, StatusBadge,
  buttonDanger, buttonPrimary, buttonSecondary, card, inputBase,
} from './ui'

export function AdminOrderDetail({ id }: { id: string }) {
  const { data, error, loading, refreshing, reload, updatedAt, setData } = useAdminQuery(
    `order:${id}`,
    () => api.admin.orders.get(id).then(r => r.order),
  )

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <Link href="/admin/pedidos" className="inline-flex items-center gap-1 min-h-8 text-sm font-semibold text-leaf-700 hover:underline">
            <ChevronLeft className="w-4 h-4" aria-hidden /> Pedidos
          </Link>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink">Pedido #{id}</h1>
        </div>
        <RefreshButton onClick={reload} refreshing={refreshing} updatedAt={updatedAt} />
      </div>

      {loading && <LoadingBlock label="Carregando pedido..." />}
      {!loading && !data && <ErrorBlock message={error ?? 'Não foi possível carregar.'} onRetry={reload} />}
      {data && (
        <>
          <StaleNotice message={error} />
          <OrderView order={data} onChanged={setData} onConflict={reload} />
        </>
      )}
    </div>
  )
}

function OrderView({
  order, onChanged, onConflict,
}: { order: AdminOrder; onChanged: (o: AdminOrder) => void; onConflict: () => void }) {
  const addToast = useToastStore(s => s.addToast)
  const [busy, setBusy] = useState<OrderStatus | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)

  async function changeStatus(status: OrderStatus, note?: string): Promise<boolean> {
    if (busy) return false
    setBusy(status)
    try {
      const { order: updated } = await api.admin.orders.setStatus(order.id, status, note)
      onChanged(updated)
      addToast(`Pedido #${order.id}: ${ORDER_STATUS_LABELS[updated.status].toLowerCase()}.`, 'success')
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Outra pessoa (ou o próprio cliente) mudou o pedido: mostra o estado atual.
        addToast('O status deste pedido mudou em outro lugar. Recarregamos os dados; confira antes de agir.', 'error')
        onConflict()
      } else {
        addToast(errorMessage(err), 'error')
      }
      return false
    } finally {
      setBusy(null)
    }
  }

  const advance = order.nextStatuses.filter(s => s !== 'cancelled')
  const canCancel = order.nextStatuses.includes('cancelled')
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const events = [...order.events].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const address = order.address

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <section className={cn(card, 'p-5')} aria-labelledby="order-actions">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="order-actions" className="sr-only">Situação e ações</h2>
            <StatusBadge status={order.status} />
            <span className="text-sm text-gray-500">Feito em {formatDateTime(order.createdAt)}</span>
          </div>
          {advance.length > 0 || canCancel ? (
            <div className="flex flex-wrap gap-2 mt-4">
              {advance.map(status => (
                <button
                  key={status}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void changeStatus(status)}
                  className={buttonPrimary}
                >
                  {busy === status && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                  {STATUS_ACTION_LABELS[status]}
                </button>
              ))}
              {canCancel && (
                <button type="button" disabled={busy !== null} onClick={() => setCancelOpen(true)} className={buttonDanger}>
                  Cancelar pedido
                </button>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500">
              {order.status === 'delivered' ? 'Pedido entregue. Não há mais etapas.' : 'Pedido cancelado. Não há mais etapas.'}
            </p>
          )}
        </section>

        <section className={cn(card, 'overflow-x-auto')} aria-labelledby="order-items">
          <h2 id="order-items" className="font-display text-lg font-bold text-ink px-5 pt-4 pb-2">
            Itens ({itemCount} {itemCount === 1 ? 'unidade' : 'unidades'})
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-semibold text-gray-500">
                <th scope="col" className="px-5 py-2">Produto</th>
                <th scope="col" className="px-3 py-2 text-right">Qtd.</th>
                <th scope="col" className="px-3 py-2 text-right">Preço</th>
                <th scope="col" className="px-5 py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.items.map(item => (
                <tr key={item.id}>
                  <td className="px-5 py-2.5 text-ink">
                    <Link href={`/admin/produtos/${item.productId}`} className="hover:underline">{item.productName}</Link>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">{item.quantity}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(item.price)}<span className="text-gray-500">/{item.unit}</span>
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums whitespace-nowrap font-semibold text-ink">
                    {formatCurrency(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-gray-200 text-sm">
              <TotalRow label="Subtotal" value={formatCurrency(order.subtotal)} />
              {order.discount > 0 && <TotalRow label="Desconto" value={`− ${formatCurrency(order.discount)}`} />}
              <TotalRow label="Entrega" value={order.deliveryFee > 0 ? formatCurrency(order.deliveryFee) : 'Grátis'} />
              <TotalRow label="Total" value={formatCurrency(order.total)} strong />
            </tfoot>
          </table>
        </section>

        <section className={cn(card, 'p-5')} aria-labelledby="order-timeline">
          <h2 id="order-timeline" className="font-display text-lg font-bold text-ink mb-3">Linha do tempo</h2>
          {events.length === 0 ? (
            <p className="text-sm text-gray-500">Sem registros de mudança de status.</p>
          ) : (
            <ol className="space-y-3">
              {events.map((event, index) => (
                <li key={`${event.createdAt}-${index}`} className="flex gap-3">
                  <span aria-hidden className={cn('mt-1.5 w-2.5 h-2.5 rounded-full flex-shrink-0', event.status === 'cancelled' ? 'bg-tomato-500' : 'bg-leaf-600')} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{ORDER_STATUS_LABELS[event.status] ?? event.status}</p>
                    <p className="text-xs text-gray-500 tabular-nums">{formatDateTime(event.createdAt)}</p>
                    {event.note && <p className="mt-0.5 text-sm text-gray-700">{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="space-y-4">
        <InfoCard title="Cliente">
          <p className="font-semibold text-ink">{order.customer.name}</p>
          <p><a href={`tel:${order.customer.phone.replace(/\D/g, '')}`} className="text-leaf-700 hover:underline">{order.customer.phone}</a></p>
          <p className="break-all"><a href={`mailto:${order.customer.email}`} className="text-leaf-700 hover:underline">{order.customer.email}</a></p>
        </InfoCard>

        <InfoCard title="Entrega">
          <p className="font-semibold text-ink tabular-nums">{formatDeliveryDate(order.deliveryDate)}, {order.deliveryTime}</p>
          <p>{address.street}, {address.number}{address.complement ? `, ${address.complement}` : ''}</p>
          <p>{address.neighborhood}</p>
          <p>{address.city}/{address.state}</p>
          <p className="tabular-nums">CEP {address.zipCode}</p>
        </InfoCard>

        <InfoCard title="Pagamento">
          <p className="font-semibold text-ink">{PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
          <p className={order.paymentStatus === 'paid' ? 'text-leaf-700' : undefined}>
            {PAYMENT_STATUS_LABELS[order.paymentStatus as PaymentStatus] ?? order.paymentStatus}
          </p>
          {order.changeFor != null && order.changeFor > 0 && (
            <p className="tabular-nums">
              Troco para {formatCurrency(order.changeFor)} (levar {formatCurrency(Math.max(0, order.changeFor - order.total))})
            </p>
          )}
          {order.paymentMethod === 'cash' && order.changeFor == null && <p>Sem troco</p>}
        </InfoCard>

        <InfoCard title="Observações">
          <p className="whitespace-pre-line">{order.notes || 'Sem observações.'}</p>
        </InfoCard>
      </div>

      {cancelOpen && (
        <CancelDialog
          orderId={order.id}
          busy={busy === 'cancelled'}
          onClose={() => setCancelOpen(false)}
          onConfirm={async reason => {
            const ok = await changeStatus('cancelled', reason || undefined)
            if (ok) setCancelOpen(false)
          }}
        />
      )}
    </div>
  )
}

function TotalRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <tr>
      <th scope="row" colSpan={3} className={cn('px-5 py-1.5 text-right font-normal text-gray-600', strong && 'font-semibold text-ink pb-4')}>
        {label}
      </th>
      <td className={cn('px-5 py-1.5 text-right tabular-nums whitespace-nowrap', strong ? 'font-display text-lg font-extrabold text-ink pb-4' : 'text-ink')}>
        {value}
      </td>
    </tr>
  )
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={cn(card, 'p-5 text-sm text-gray-700 space-y-0.5')}>
      <h2 className="font-display text-base font-bold text-ink mb-2">{title}</h2>
      {children}
    </section>
  )
}

function CancelDialog({
  orderId, busy, onClose, onConfirm,
}: { orderId: string; busy: boolean; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('')
  const textRef = useRef<HTMLTextAreaElement>(null)
  const titleId = useId()
  const reasonId = useId()

  useEffect(() => {
    textRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/50" aria-hidden onClick={busy ? undefined : onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative w-full max-w-md bg-white rounded-2xl p-6">
        <h2 id={titleId} className="font-display text-xl font-extrabold text-ink">Cancelar o pedido #{orderId}?</h2>
        <p className="mt-2 text-sm text-gray-600">
          O cliente verá o pedido como cancelado. Essa ação não pode ser desfeita pelo painel.
        </p>
        <form
          className="mt-4"
          onSubmit={event => {
            event.preventDefault()
            void onConfirm(reason.trim())
          }}
        >
          <label htmlFor={reasonId} className="block text-sm font-semibold text-ink mb-1">Motivo (opcional)</label>
          <textarea
            id={reasonId}
            ref={textRef}
            value={reason}
            onChange={e => setReason(e.target.value)}
            maxLength={200}
            rows={3}
            placeholder="Ex.: cliente pediu por telefone, produto em falta"
            className={cn(inputBase, 'py-2 resize-y')}
          />
          <p className="mt-1 text-xs text-gray-500 text-right tabular-nums">{reason.length}/200</p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={buttonSecondary}>Voltar</button>
            <button type="submit" disabled={busy} className={cn(buttonPrimary, 'bg-tomato-600 hover:bg-tomato-700 focus:ring-tomato-100')}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
              Cancelar pedido
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
