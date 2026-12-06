'use client'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useState } from 'react'
import { ImageOff, Loader2, Plus, Search } from 'lucide-react'
import { api } from '@/lib/api'
import { cn, formatCurrency } from '@/lib/utils'
import { useToastStore } from '@/store/toastStore'
import type { AdminProduct } from '@/types'
import { useAdminQuery } from './hooks'
import { LOW_STOCK, errorMessage, isAllowedImage, moneyInput, parseMoney, parsePage, parseStock } from './format'
import {
  ErrorBlock, LoadingBlock, PageHeader, Pagination, RefreshButton, StaleNotice,
  buttonPrimary, buttonSecondary, card, inputBase,
} from './ui'

const PAGE_SIZE = 20

// Filtro na URL em português; na API, em inglês.
const FILTERS = [
  { value: 'ativos', api: 'active', label: 'Ativos na loja' },
  { value: 'fora-da-loja', api: 'inactive', label: 'Fora da loja' },
  { value: 'estoque-baixo', api: 'low-stock', label: `Estoque baixo (até ${LOW_STOCK})` },
] as const

type ApiFilter = (typeof FILTERS)[number]['api']

export function AdminProductList() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const filter = FILTERS.find(f => f.value === params.get('filtro'))
  const apiStatus: ApiFilter | '' = filter?.api ?? ''
  const q = (params.get('busca') ?? '').slice(0, 100)
  const page = parsePage(params.get('pagina'))

  const { data, error, loading, refreshing, reload, updatedAt, setData } = useAdminQuery(
    `products:${apiStatus}:${q}:${page}`,
    () => api.admin.products.list({ status: apiStatus, q, page, limit: PAGE_SIZE }),
  )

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

  // Troca o produto na lista sem recarregar a página inteira.
  function replaceProduct(product: AdminProduct) {
    if (!data) return
    setData({ ...data, data: data.data.map(p => (p.id === product.id ? product : p)) })
  }

  const hasFilters = Boolean(filter || q)

  return (
    <div>
      <PageHeader title="Produtos">
        <RefreshButton onClick={reload} refreshing={refreshing} updatedAt={updatedAt} />
        <Link href="/admin/produtos/novo" className={buttonPrimary}>
          <Plus className="w-4 h-4" aria-hidden /> Novo produto
        </Link>
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div>
          <label htmlFor="product-filter" className="block text-sm font-semibold text-ink mb-1">Mostrar</label>
          <select
            id="product-filter"
            value={filter?.value ?? ''}
            onChange={e => router.push(hrefWith({ filtro: e.target.value, pagina: null }), { scroll: false })}
            className={cn(inputBase, 'w-56')}
          >
            <option value="">Todos os produtos</option>
            {FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>
        <form key={q} onSubmit={onSearch} role="search" className="flex items-end gap-2 flex-1 min-w-64">
          <div className="flex-1">
            <label htmlFor="product-search" className="block text-sm font-semibold text-ink mb-1">Buscar</label>
            <input
              id="product-search"
              name="busca"
              type="search"
              defaultValue={q}
              maxLength={100}
              placeholder="Nome, marca ou slug"
              className={inputBase}
            />
          </div>
          <button type="submit" className={buttonPrimary}>
            <Search className="w-4 h-4" aria-hidden /> Buscar
          </button>
        </form>
        {hasFilters && <Link href={pathname} scroll={false} className={buttonSecondary}>Limpar filtros</Link>}
      </div>

      {loading && <LoadingBlock label="Carregando produtos..." />}
      {!loading && !data && <ErrorBlock message={error ?? 'Não foi possível carregar.'} onRetry={reload} />}
      {data && (
        <>
          <StaleNotice message={error} />
          {data.data.length === 0 ? (
            <div className={cn(card, 'p-8 text-center text-sm text-gray-500')}>
              {page > 1 && data.total > 0 ? (
                <>
                  Esta página não tem produtos.{' '}
                  <Link href={hrefWith({ pagina: null })} className="font-semibold text-leaf-700 hover:underline">Voltar para a primeira página</Link>
                </>
              ) : hasFilters ? (
                <>
                  Nenhum produto com esses filtros.{' '}
                  <Link href={pathname} className="font-semibold text-leaf-700 hover:underline">Ver todos os produtos</Link>
                </>
              ) : (
                <>
                  Nenhum produto cadastrado.{' '}
                  <Link href="/admin/produtos/novo" className="font-semibold text-leaf-700 hover:underline">Cadastrar o primeiro</Link>
                </>
              )}
            </div>
          ) : (
            <div className={cn(card, 'overflow-x-auto')}>
              <table className="w-full text-sm">
                <caption className="sr-only">Produtos da loja</caption>
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-semibold text-gray-500">
                    <th scope="col" className="px-4 py-3">Produto</th>
                    <th scope="col" className="px-3 py-3">Preço (R$)</th>
                    <th scope="col" className="px-3 py-3">Estoque</th>
                    <th scope="col" className="px-3 py-3">Situação</th>
                    <th scope="col" className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.data.map(product => (
                    // key com updatedAt: quando o produto muda, a linha recomeça com os valores novos.
                    <ProductRow key={`${product.id}:${product.updatedAt}`} product={product} onSaved={replaceProduct} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            page={data.page}
            pages={data.pages}
            total={data.total}
            noun={['produto', 'produtos']}
            hrefFor={p => hrefWith({ pagina: p })}
          />
        </>
      )}
    </div>
  )
}

function ProductRow({ product, onSaved }: { product: AdminProduct; onSaved: (p: AdminProduct) => void }) {
  const addToast = useToastStore(s => s.addToast)
  const [price, setPrice] = useState(moneyInput(product.price))
  const [stock, setStock] = useState(String(product.stock))
  const [saving, setSaving] = useState<'values' | 'active' | null>(null)
  const [rowError, setRowError] = useState('')

  const parsedPrice = parseMoney(price)
  const parsedStock = parseStock(stock)
  const priceChanged = parsedPrice === null || parsedPrice !== product.price
  const stockChanged = parsedStock === null || parsedStock !== product.stock
  const dirty = priceChanged || stockChanged

  async function saveValues(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    if (parsedPrice === null || parsedPrice <= 0 || parsedPrice > 100_000) {
      setRowError('Preço inválido. Use um valor como 12,90.')
      return
    }
    if (parsedStock === null || parsedStock > 100_000) {
      setRowError('Estoque deve ser um número inteiro de 0 a 100.000.')
      return
    }
    if (product.originalPrice != null && parsedPrice >= product.originalPrice) {
      setRowError(`O preço precisa ser menor que o preço "de" (${formatCurrency(product.originalPrice)}). Ajuste no formulário completo.`)
      return
    }
    setRowError('')
    setSaving('values')
    try {
      const body: { price?: number; stock?: number } = {}
      if (parsedPrice !== product.price) body.price = parsedPrice
      if (parsedStock !== product.stock) body.stock = parsedStock
      const { product: updated } = await api.admin.products.update(product.id, body)
      addToast(`${updated.name}: preço e estoque salvos.`, 'success')
      onSaved(updated)
    } catch (err) {
      setRowError(errorMessage(err))
      addToast(errorMessage(err), 'error')
    } finally {
      setSaving(null)
    }
  }

  async function toggleActive() {
    if (saving) return
    setSaving('active')
    try {
      if (product.active) {
        await api.admin.products.remove(product.id)
        addToast(`${product.name} foi retirado da loja.`, 'success')
        onSaved({ ...product, active: false })
      } else {
        const { product: updated } = await api.admin.products.update(product.id, { active: true })
        addToast(`${updated.name} voltou para a loja.`, 'success')
        onSaved(updated)
      }
    } catch (err) {
      addToast(errorMessage(err), 'error')
    } finally {
      setSaving(null)
    }
  }

  const priceId = `price-${product.id}`
  const stockId = `stock-${product.id}`
  const errorId = `row-error-${product.id}`
  const formId = `row-form-${product.id}`
  const low = product.active && product.stock <= LOW_STOCK

  return (
    <tr className={cn('align-top', !product.active && 'bg-gray-50/70')}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3 min-w-56">
          <Thumb src={product.image} />
          <div className="min-w-0">
            <Link href={`/admin/produtos/${product.id}`} className="font-semibold text-ink hover:text-leaf-700 hover:underline line-clamp-2">
              {product.name}
            </Link>
            <p className="text-xs text-gray-500 truncate">
              {[product.brand, product.category].filter(Boolean).join(', ')}{product.unit ? ` (${product.unit})` : ''}
            </p>
          </div>
        </div>
        {rowError && <p id={errorId} role="alert" className="mt-2 text-xs text-tomato-700">{rowError}</p>}
      </td>
      <td className="px-3 py-3">
        <label htmlFor={priceId} className="sr-only">Preço de {product.name}</label>
        <input
          id={priceId}
          form={formId}
          inputMode="decimal"
          value={price}
          onChange={e => setPrice(e.target.value)}
          aria-invalid={parsedPrice === null || undefined}
          aria-describedby={rowError ? errorId : undefined}
          className={cn(inputBase, 'w-28 tabular-nums text-right', priceChanged && 'border-yolk-500')}
        />
        {product.originalPrice != null && (
          <p className="mt-1 text-xs text-gray-500 tabular-nums">De {formatCurrency(product.originalPrice)}</p>
        )}
      </td>
      <td className="px-3 py-3">
        <label htmlFor={stockId} className="sr-only">Estoque de {product.name}</label>
        <input
          id={stockId}
          form={formId}
          inputMode="numeric"
          value={stock}
          onChange={e => setStock(e.target.value)}
          aria-invalid={parsedStock === null || undefined}
          aria-describedby={rowError ? errorId : undefined}
          className={cn(inputBase, 'w-24 tabular-nums text-right', stockChanged && 'border-yolk-500', low && !stockChanged && 'border-tomato-300 text-tomato-700')}
        />
        {low && <p className="mt-1 text-xs text-tomato-700">{product.stock === 0 ? 'Esgotado' : 'Estoque baixo'}</p>}
      </td>
      <td className="px-3 py-3 whitespace-nowrap">
        <span className={cn('inline-flex px-2.5 py-1 rounded-full text-xs font-semibold', product.active ? 'bg-leaf-50 text-leaf-800' : 'bg-gray-100 text-gray-600')}>
          {product.active ? 'Na loja' : 'Fora da loja'}
        </span>
      </td>
      <td className="px-4 py-3">
        <form id={formId} onSubmit={saveValues} className="flex justify-end gap-2 whitespace-nowrap">
          {dirty && (
            <>
              <button type="submit" disabled={saving !== null} className={buttonPrimary}>
                {saving === 'values' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                Salvar
              </button>
              <button
                type="button"
                disabled={saving !== null}
                onClick={() => { setPrice(moneyInput(product.price)); setStock(String(product.stock)); setRowError('') }}
                className={buttonSecondary}
              >
                Desfazer
              </button>
            </>
          )}
          {!dirty && (
            <button type="button" disabled={saving !== null} onClick={() => void toggleActive()} className={buttonSecondary}>
              {saving === 'active' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
              {product.active ? 'Retirar da loja' : 'Colocar na loja'}
            </button>
          )}
        </form>
      </td>
    </tr>
  )
}

function Thumb({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (!isAllowedImage(src) || failed) {
    return (
      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0" aria-hidden>
        <ImageOff className="w-4 h-4 text-gray-400" />
      </div>
    )
  }
  return (
    <div className="relative w-10 h-10 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
      <Image src={src} alt="" fill sizes="40px" className="object-cover" onError={() => setFailed(true)} />
    </div>
  )
}
