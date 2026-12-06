// Regra única de preço do pedido. O site só exibe o que o servidor calcula.
export const FREE_SHIPPING_THRESHOLD_CENTS = 100_00
export const DELIVERY_FEE_CENTS = 9_90
export const PIX_DISCOUNT_PERCENT = 5

export const PAYMENT_METHODS = ['pix', 'card_delivery', 'cash', 'voucher'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export interface PricedItem {
  priceCents: number
  quantity: number
}

export function calcTotals(items: PricedItem[], paymentMethod: PaymentMethod) {
  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0)
  const discountCents =
    paymentMethod === 'pix' ? Math.round((subtotalCents * PIX_DISCOUNT_PERCENT) / 100) : 0
  // O frete grátis olha o subtotal dos produtos, antes do desconto do Pix.
  const deliveryFeeCents = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : DELIVERY_FEE_CENTS
  const totalCents = subtotalCents - discountCents + deliveryFeeCents
  return { subtotalCents, discountCents, deliveryFeeCents, totalCents }
}
