'use client'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Search } from 'lucide-react'
import { api } from '@/lib/api'
import { ORDER_STATUS_LABELS, PAYMENT_LABELS, formatDeliveryDate } from '@/lib/shop'
import { cn, formatCurrency } from '@/lib/utils'
import type { PaymentStatus } from '@/types'
import { useAdminQuery, useAutoRefresh } from './hooks'
import { ORDER_STATUSES, PAYMENT_STATUS_LABELS, formatDateTime, isOrderStatus, parsePage } from './format'
import {
  ErrorBlock, LoadingBlock, PageHeader, Pagination, RefreshButton, StaleNotice, StatusBadge,
  buttonPrimary, buttonSecondary, card, inputBase,
} from './ui'

const PAGE_SIZE = 20

export function AdminOrderList() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const statusParam = params.get('status')
  const status = isOrderStatus(statusParam) ? statusParam : ''
  const q = (params.get('busca') ?? '').slice(0, 100)
  const page = parsePage(params.get('pagina'))

  const { data, error, loading, refreshing, reload, updatedAt } = useAdminQuery(
    `orders:${status}:${q}:${page}`,
    () => api.admin.orders.list({ status, q, page, limit: PAGE_SIZE }),
  )
  useAutoRefresh(reload)

  const hrefWith = useCallback((changes: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '' || (key === 'pagina' && value === 1)) next.delete(key)
      else next.set(key, String(value))
    }
    const qs = next.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }, [params, pathname])

  function onSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    router.push(hrefWith({ busca: String(form.get('busca') ?? '').trim(), pagina: null }), { scroll: false })
  }

  const hasFilters = Boolean(status || q)

  return (
    <div>
      <PageHeader title="Pedidos">
        <RefreshButton onClick={reload} refreshing={refreshing} updatedAt={updatedAt} />
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div>
          <label htmlFor="order-status" className="block text-sm font-semibold text-ink mb-1">Status</label>
          <select
            id="order-status"
            value={status}
            onChange={e => router.push(hrefWith({ status: e.target.value, pagina: null }), { scroll: false })}
            className={cn(inputBase, 'w-56')}
          >
            <option value="">Todos os status</option>
            {ORDER_STATUSES.map(s => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
          </select>
        </div>
        {/* key: se a busca mudar pela URL (voltar do navegador), o campo acompanha. */}
        <form key={q} onSubmit={onSearch} role="search" className="flex items-end gap-2 flex-1 min-w-64">
          <div className="flex-1">
            <label htmlFor="order-search" className="block text-sm font-semibold text-ink mb-1">Buscar</label>
            <input
              id="order-search"
              name="busca"
              type="search"
              defaultValue={q}
              maxLength={100}
              placeholder="Código, nome ou e-mail do cliente"
              className={inputBase}
            />
          </div>
          <button type="submit" className={buttonPrimary}>
            <Search className="w-4 h-4" aria-hidden /> Buscar
          </button>
        </form>
        {hasFilters && (
          <Link href={pathname} scroll={false} className={buttonSecondary}>Limpar filtros</Link>
        )}
      </div>

      {loading && <LoadingBlock label="Carregando pedidos..." />}
      {!loading && !data && <ErrorBlock message={error ?? 'Não foi possível carregar.'} onRetry={reload} />}
      {data && (
        <>
          <StaleNotice message={error} />
          {data.data.length === 0 ? (
            <div className={cn(card, 'p-8 text-center text-sm text-gray-500')}>
              {page > 1 && data.total > 0 ? (
                <>
                  Esta página não tem pedidos.{' '}
                  <Link href={hrefWith({ pagina: null })} className="font-semibold text-leaf-700 hover:underline">Voltar para a primeira página</Link>
                </>
              ) : hasFilters ? (
                <>
                  Nenhum pedido com esses filtros.{' '}
                  <Link href={pathname} className="font-semibold text-leaf-700 hover:underline">Ver todos os pedidos</Link>
                </>
              ) : (
                'Ainda não há pedidos. Eles aparecem aqui assim que um cliente finalizar uma compra.'
              )}
            </div>
          ) : (
            <div className={cn(card, 'overflow-x-auto')}>
              <table className="w-full text-sm">
                <caption className="sr-only">Pedidos da loja</caption>
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-semibold text-gray-500">
                    <th scope="col" className="px-4 py-3">Código</th>
                    <th scope="col" className="px-4 py-3">Cliente</th>
                    <th scope="col" className="px-4 py-3">Entrega</th>
                    <th scope="col" className="px-4 py-3">Pagamento</th>
                    <th scope="col" className="px-4 py-3 text-right">Total</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.data.map(order => (
                    <tr key={order.id} className="hover:bg-gray-50 align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link
                          href={`/admin/pedidos/${encodeURIComponent(order.id)}`}
                          className="font-semibold text-leaf-700 hover:underline focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100 rounded"
                        >
                          #{order.id}
                        </Link>
                        <p className="text-xs text-gray-500 tabular-nums">{formatDateTime(order.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3 max-w-56">
                        <p className="text-ink truncate">{order.customer.name}</p>
                        <p className="text-xs text-gray-500 truncate">{order.customer.email}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-ink tabular-nums">{formatDeliveryDate(order.deliveryDate)}</p>
                        <p className="text-xs text-gray-500">{order.deliveryTime}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-ink">{PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
                        <p className={cn('text-xs', order.paymentStatus === 'paid' ? 'text-leaf-700' : 'text-gray-500')}>
                          {PAYMENT_STATUS_LABELS[order.paymentStatus as PaymentStatus] ?? order.paymentStatus}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            page={data.page}
            pages={data.pages}
            total={data.total}
            noun={['pedido', 'pedidos']}
            hrefFor={p => hrefWith({ pagina: p })}
          />
        </>
      )}
    </div>
  )
}
