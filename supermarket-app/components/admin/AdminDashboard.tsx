'use client'
import Link from 'next/link'
import { api } from '@/lib/api'
import { formatCurrency, cn } from '@/lib/utils'
import { useAdminQuery } from './hooks'
import { ORDER_STATUSES } from './format'
import { ErrorBlock, LoadingBlock, PageHeader, RefreshButton, StaleNotice, StatusBadge, card } from './ui'

export function AdminDashboard() {
  const { data, error, loading, refreshing, reload, updatedAt } = useAdminQuery('stats', () => api.admin.stats())

  return (
    <div>
      <PageHeader title="Resumo">
        <RefreshButton onClick={reload} refreshing={refreshing} updatedAt={updatedAt} />
      </PageHeader>

      {loading && <LoadingBlock />}
      {!loading && !data && <ErrorBlock message={error ?? 'Não foi possível carregar.'} onRetry={reload} />}
      {data && (
        <>
          <StaleNotice message={error} />
          <section aria-label="Vendas" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Metric label="Pedidos hoje" value={data.today.orders.toLocaleString('pt-BR')} />
            <Metric label="Faturamento hoje" value={formatCurrency(data.today.revenue)} />
            <Metric label="Pedidos nos últimos 7 dias" value={data.week.orders.toLocaleString('pt-BR')} />
            <Metric label="Faturamento nos últimos 7 dias" value={formatCurrency(data.week.revenue)} />
          </section>
          <p className="mt-2 text-xs text-gray-500">Pedidos cancelados não entram nesses números.</p>

          <div className="grid lg:grid-cols-2 gap-4 mt-6">
            <section className={cn(card, 'p-5')} aria-labelledby="by-status">
              <h2 id="by-status" className="font-display text-lg font-bold text-ink mb-3">Pedidos por status</h2>
              <ul className="divide-y divide-gray-100">
                {ORDER_STATUSES.map(status => (
                  <li key={status}>
                    <Link
                      href={`/admin/pedidos?status=${status}`}
                      className="flex items-center justify-between gap-3 min-h-10 py-1.5 rounded-lg hover:bg-gray-50 px-2 -mx-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
                    >
                      <StatusBadge status={status} />
                      <span className="font-semibold tabular-nums text-ink">
                        {(data.byStatus[status] ?? 0).toLocaleString('pt-BR')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className={cn(card, 'p-5')} aria-labelledby="low-stock">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 id="low-stock" className="font-display text-lg font-bold text-ink">Estoque baixo</h2>
                <Link href="/admin/produtos?filtro=estoque-baixo" className="text-sm font-semibold text-leaf-700 hover:underline">
                  Ver todos
                </Link>
              </div>
              {data.lowStock.length === 0 ? (
                <p className="text-sm text-gray-500 py-4">Nenhum produto ativo com 5 unidades ou menos. Nada a repor agora.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {data.lowStock.map(product => (
                    <li key={product.id}>
                      <Link
                        href={`/admin/produtos/${product.id}`}
                        className="flex items-center justify-between gap-3 min-h-10 py-1.5 rounded-lg hover:bg-gray-50 px-2 -mx-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
                      >
                        <span className="text-sm text-ink truncate">{product.name}</span>
                        <span className={cn('text-sm font-semibold tabular-nums whitespace-nowrap', product.stock === 0 ? 'text-tomato-700' : 'text-ink')}>
                          {product.stock === 0 ? 'Esgotado' : `${product.stock} em estoque`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section aria-label="Cadastros" className="grid grid-cols-2 gap-3 mt-6">
            <Metric label="Produtos ativos na loja" value={data.products.toLocaleString('pt-BR')} href="/admin/produtos?filtro=ativos" />
            <Metric label="Clientes cadastrados" value={data.customers.toLocaleString('pt-BR')} />
          </section>
        </>
      )}
    </div>
  )
}

function Metric({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="font-display mt-1 text-2xl font-extrabold text-ink tabular-nums">{value}</p>
    </>
  )
  if (href) {
    return (
      <Link href={href} className={cn(card, 'block p-4 hover:border-leaf-300 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100')}>
        {body}
      </Link>
    )
  }
  return <div className={cn(card, 'p-4')}>{body}</div>
}
