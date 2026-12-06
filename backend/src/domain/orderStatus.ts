import type { OrderStatus } from '@prisma/client'

// Caminho do pedido: cada status só avança para os listados aqui.
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['delivering', 'cancelled'],
  delivering: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export const ORDER_STATUSES = Object.keys(TRANSITIONS) as OrderStatus[]

export function nextStatuses(from: OrderStatus): OrderStatus[] {
  return TRANSITIONS[from]
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

// O cliente só cancela enquanto a loja ainda não começou a separar.
export function customerCanCancel(status: OrderStatus): boolean {
  return status === 'pending' || status === 'confirmed'
}
