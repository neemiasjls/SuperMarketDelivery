// Regras comerciais exibidas no site. O valor que vale é sempre o calculado pelo
// servidor (backend/src/domain/pricing.ts); aqui é só para mostrar a estimativa.
export const FREE_SHIPPING_THRESHOLD = 100
export const DELIVERY_FEE = 9.9
export const PIX_DISCOUNT_PERCENT = 5

export const MAX_QTY_PER_ITEM = 99
export const MAX_CART_ITEMS = 50

export const STORE_HOURS = 'Segunda a sábado, 7h às 20h · Domingo, 7h às 12h'

export function estimateDeliveryFee(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : DELIVERY_FEE
}

export function estimatePixDiscount(subtotal: number): number {
  return Math.round(subtotal * PIX_DISCOUNT_PERCENT) / 100
}

export const PAYMENT_LABELS: Record<string, string> = {
  pix: 'Pix',
  card_delivery: 'Cartão na entrega',
  cash: 'Dinheiro na entrega',
  voucher: 'Vale-alimentação na entrega',
  credit: 'Cartão de crédito',
  debit: 'Cartão de débito',
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Aguardando pagamento',
  confirmed: 'Confirmado',
  preparing: 'Em separação',
  delivering: 'Saiu para entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
}

export const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

// '2026-12-08' -> '08/12/2026'; texto livre de pedidos antigos volta como está.
export function formatDeliveryDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value
}
