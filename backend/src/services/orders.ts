import { randomInt } from 'crypto'
import { Prisma, OrderStatus } from '@prisma/client'
import { prisma } from '../data/prisma'
import { HttpError } from '../lib/http'
import { canTransition } from '../domain/orderStatus'
import { logger } from '../lib/logger'

// Sem 0/O, 1/I/L: o código é ditado por telefone e lido em comprovante.
const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function newOrderId(): string {
  let code = ''
  for (let i = 0; i < 8; i++) code += ID_ALPHABET[randomInt(ID_ALPHABET.length)]
  return `PED-${code}`
}

type Tx = Prisma.TransactionClient

// Muda o status dentro de uma transação, travando a linha do pedido para que
// duas ações simultâneas (ex.: cliente cancela enquanto a loja confirma) não
// devolvam o estoque duas vezes.
export async function changeStatus(tx: Tx, orderId: string, to: OrderStatus, note?: string | null) {
  const locked = await tx.$queryRaw<{ status: OrderStatus }[]>`
    SELECT "status" FROM "orders" WHERE "id" = ${orderId} FOR UPDATE`
  if (!locked.length) throw new HttpError(404, 'Pedido não encontrado')

  const from = locked[0].status
  if (!canTransition(from, to)) {
    throw new HttpError(409, 'Este pedido não pode mais mudar para esse status')
  }

  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } })
  const data: Prisma.OrderUpdateInput = {
    status: to,
    events: { create: { status: to, note: note ?? null } },
  }

  if (to === 'cancelled') {
    for (const item of order.items) {
      await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } })
    }
    if (order.paymentStatus === 'paid') data.paymentStatus = 'refunded'
  }
  // Pagamento na entrega é recebido quando o pedido chega.
  if (to === 'delivered' && order.paymentStatus === 'pending') data.paymentStatus = 'paid'

  return tx.order.update({ where: { id: orderId }, data, include: { items: true, events: true } })
}

// Pix não pago no prazo: cancela e devolve o estoque reservado.
export async function cancelExpiredPixOrders(now = new Date()): Promise<number> {
  const expired = await prisma.order.findMany({
    where: { status: 'pending', paymentMethod: 'pix', paymentStatus: 'pending', pixExpiresAt: { lt: now } },
    select: { id: true },
    take: 100,
  })
  let cancelled = 0
  for (const { id } of expired) {
    try {
      await prisma.$transaction(tx => changeStatus(tx, id, 'cancelled', 'Pix não pago dentro do prazo'))
      cancelled++
    } catch (err) {
      logger.warn('não foi possível expirar pedido Pix', { orderId: id, message: err instanceof Error ? err.message : String(err) })
    }
  }
  return cancelled
}
