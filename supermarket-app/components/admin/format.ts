import { ApiError } from '@/lib/api'
import type { OrderStatus, PaymentStatus } from '@/types'

// Mesmo limite do backend (routes/admin.ts) para "estoque baixo".
export const LOW_STOCK = 5

export const ORDER_STATUSES: OrderStatus[] = [
  'pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled',
]

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  refunded: 'Estornado',
}

// Rótulo do botão que leva o pedido a cada status.
export const STATUS_ACTION_LABELS: Record<OrderStatus, string> = {
  pending: 'Voltar para aguardando',
  confirmed: 'Confirmar pagamento',
  preparing: 'Iniciar separação',
  delivering: 'Saiu para entrega',
  delivered: 'Marcar como entregue',
  cancelled: 'Cancelar pedido',
}

export function isOrderStatus(value: string | null): value is OrderStatus {
  return value !== null && (ORDER_STATUSES as string[]).includes(value)
}

// O painel é da loja em Vila Aurora/SP: horários sempre no fuso de Brasília.
const TIME_ZONE = 'America/Sao_Paulo'

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('pt-BR', {
    timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })
}

// Aceita "12,50", "1.234,56", "12.50" e "R$ 12,50". Devolve null se não for um valor válido.
export function parseMoney(text: string): number | null {
  let value = text.replace(/R\$/i, '').replace(/\s/g, '')
  if (!value) return null
  if (value.includes(',')) value = value.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  return Number(value)
}

export function moneyInput(value: number | null | undefined): string {
  return value == null ? '' : value.toFixed(2).replace('.', ',')
}

export function parseStock(text: string): number | null {
  const value = text.trim()
  if (!/^\d+$/.test(value)) return null
  return Number(value)
}

export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}

// Espelha a regra do backend: caminho local do site ou HTTPS no Unsplash
// (único host liberado no next/image e na CSP).
export function isAllowedImage(src: string): boolean {
  if (/^\/[A-Za-z0-9/_.-]+$/.test(src) && !src.includes('..')) return true
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && url.hostname === 'images.unsplash.com'
  } catch {
    return false
  }
}

export function errorMessage(err: unknown, fallback = 'Não foi possível concluir. Tente de novo.'): string {
  if (err instanceof ApiError) return err.message
  return fallback
}

export function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1
}
