'use client'
import Link from 'next/link'
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ORDER_STATUS_LABELS } from '@/lib/shop'
import type { OrderStatus } from '@/types'
import { formatClock } from './format'

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'bg-yolk-100 text-ink',
  confirmed: 'bg-leaf-50 text-leaf-800',
  preparing: 'bg-leaf-100 text-leaf-900',
  delivering: 'bg-leaf-700 text-white',
  delivered: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-tomato-50 text-tomato-700',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap', STATUS_STYLES[status])}>
      {ORDER_STATUS_LABELS[status] ?? status}
    </span>
  )
}

export const buttonPrimary =
  'inline-flex items-center justify-center gap-2 min-h-9 px-4 rounded-xl bg-leaf-700 hover:bg-leaf-800 text-white text-sm font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100 disabled:opacity-60 disabled:cursor-not-allowed'
export const buttonSecondary =
  'inline-flex items-center justify-center gap-2 min-h-9 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-ink text-sm font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100 disabled:opacity-60 disabled:cursor-not-allowed'
export const buttonDanger =
  'inline-flex items-center justify-center gap-2 min-h-9 px-4 rounded-xl border border-tomato-200 bg-white hover:bg-tomato-50 text-tomato-700 text-sm font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-tomato-100 disabled:opacity-60 disabled:cursor-not-allowed'
export const inputBase =
  'w-full min-h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-500 focus:ring-4 focus:ring-leaf-100'
export const card = 'bg-white rounded-2xl border border-gray-200/70'

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function RefreshButton({
  onClick, refreshing, updatedAt,
}: { onClick: () => void; refreshing: boolean; updatedAt?: Date }) {
  return (
    <div className="flex items-center gap-2">
      {updatedAt && (
        <span className="text-xs text-gray-500 tabular-nums">Atualizado às {formatClock(updatedAt)}</span>
      )}
      <button type="button" onClick={onClick} disabled={refreshing} className={buttonSecondary}>
        <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} aria-hidden />
        Atualizar
      </button>
    </div>
  )
}

export function LoadingBlock({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-gray-500 text-sm">
      <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className={cn(card, 'p-6 text-center')}>
      <p className="flex items-center justify-center gap-2 text-sm text-tomato-700">
        <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden />
        {message}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={cn(buttonSecondary, 'mt-4')}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

// Aviso discreto quando uma atualização falha mas os dados anteriores continuam na tela.
export function StaleNotice({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="status" className="mb-3 text-xs text-tomato-700 bg-tomato-50 rounded-xl px-3 py-2">
      {message} Os dados abaixo podem estar desatualizados.
    </p>
  )
}

export function Pagination({
  page, pages, total, noun, hrefFor,
}: { page: number; pages: number; total: number; noun: [string, string]; hrefFor: (page: number) => string }) {
  const label = `${total.toLocaleString('pt-BR')} ${total === 1 ? noun[0] : noun[1]}`
  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-gray-600">
      <span className="tabular-nums">{label}</span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <PageLink href={hrefFor(page - 1)} disabled={page <= 1} label="Página anterior">
            <ChevronLeft className="w-4 h-4" aria-hidden /> Anterior
          </PageLink>
          <span className="tabular-nums px-1">Página {page} de {pages}</span>
          <PageLink href={hrefFor(page + 1)} disabled={page >= pages} label="Próxima página">
            Próxima <ChevronRight className="w-4 h-4" aria-hidden />
          </PageLink>
        </div>
      )}
    </nav>
  )
}

function PageLink({
  href, disabled, label, children,
}: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  if (disabled) {
    return <span aria-disabled="true" className={cn(buttonSecondary, 'opacity-50 cursor-not-allowed')}>{children}</span>
  }
  return <Link href={href} aria-label={label} scroll={false} className={buttonSecondary}>{children}</Link>
}

// Campo com label e mensagem de erro associadas (aria-describedby).
export function Field({
  id, label, error, hint, children, className,
}: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-tomato-700">{error}</p>}
    </div>
  )
}

export function describedBy(id: string, error?: string, hint?: string | boolean): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}
