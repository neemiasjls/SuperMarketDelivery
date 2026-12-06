// Estimativa dos totais no checkout, com as mesmas regras de backend/src/domain/pricing.ts
// (em centavos para não acumular erro de ponto flutuante).
import type { CartItem, PaymentMethod } from '@/types'
import { estimateDeliveryFee, estimatePixDiscount } from '@/lib/shop'

export interface CheckoutTotals {
  subtotal: number
  discount: number
  deliveryFee: number
  total: number
}

export function estimateTotals(items: CartItem[], method: PaymentMethod | null): CheckoutTotals {
  const subtotalCents = items.reduce((sum, i) => sum + Math.round(i.product.price * 100) * i.quantity, 0)
  const subtotal = subtotalCents / 100
  const discount = method === 'pix' ? estimatePixDiscount(subtotal) : 0
  // O frete grátis olha o subtotal dos produtos, antes do desconto do Pix.
  const deliveryFee = estimateDeliveryFee(subtotal)
  const total = Math.round((subtotal - discount + deliveryFee) * 100) / 100
  return { subtotal, discount, deliveryFee, total }
}
