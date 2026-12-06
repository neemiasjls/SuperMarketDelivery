import { Router, Request, Response } from 'express'
import { prisma } from '../data/prisma'
import { env } from '../config/env'
import { toReais } from '../lib/money'
import { buildSlots, slotKey } from '../domain/delivery'
import {
  DELIVERY_FEE_CENTS, FREE_SHIPPING_THRESHOLD_CENTS, PAYMENT_METHODS, PIX_DISCOUNT_PERCENT,
} from '../domain/pricing'

const router = Router()

// Quantos pedidos ativos já ocupam cada janela de entrega.
export async function loadSlotCounts(dates: string[]): Promise<Map<string, number>> {
  const groups = await prisma.order.groupBy({
    by: ['deliveryDate', 'deliveryTime'],
    where: { deliveryDate: { in: dates }, status: { not: 'cancelled' } },
    _count: { _all: true },
  })
  return new Map(groups.map(g => [slotKey(g.deliveryDate, g.deliveryTime), g._count._all]))
}

export async function currentSlots(now = new Date()) {
  const dates = buildSlots(now).map(d => d.date)
  return buildSlots(now, await loadSlotCounts(dates))
}

// GET /api/store — regras comerciais que o site exibe (uma fonte só).
router.get('/store', (_req: Request, res: Response): void => {
  res.setHeader('Cache-Control', 'public, max-age=300')
  res.json({
    freeShippingThreshold: toReais(FREE_SHIPPING_THRESHOLD_CENTS),
    deliveryFee: toReais(DELIVERY_FEE_CENTS),
    pixDiscountPercent: PIX_DISCOUNT_PERCENT,
    paymentMethods: PAYMENT_METHODS,
    pixSimulation: env.pixSimulation,
  })
})

// GET /api/delivery/slots
router.get('/delivery/slots', async (_req: Request, res: Response): Promise<void> => {
  res.json({ data: await currentSlots() })
})

export default router
