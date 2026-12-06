import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../data/prisma'
import { env } from '../config/env'
import { requireAuth } from '../middleware/auth'
import { HttpError, parse, optionalText } from '../lib/http'
import { toCents } from '../lib/money'
import { serializeOrder } from '../lib/serialize'
import { audit } from '../lib/audit'
import { addressSchema } from '../domain/address'
import { calcTotals, PAYMENT_METHODS } from '../domain/pricing'
import { customerCanCancel } from '../domain/orderStatus'
import { findWindow } from '../domain/delivery'
import { changeStatus, newOrderId } from '../services/orders'
import { currentSlots } from './store'

const router = Router()
router.use(requireAuth)

const MAX_ITEMS_PER_ORDER = 50
const MAX_QTY_PER_ITEM = 99
const MAX_OPEN_ORDERS = 5
const PIX_MINUTES = 30

const createSchema = z.object({
  items: z
    .array(z.object({
      productId: z.string().min(1).max(40),
      quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
    }))
    .min(1, 'O carrinho está vazio')
    .max(MAX_ITEMS_PER_ORDER, `O pedido pode ter até ${MAX_ITEMS_PER_ORDER} itens`),
  paymentMethod: z.enum(PAYMENT_METHODS),
  // Troco para quanto (só dinheiro), em reais.
  changeFor: z.number().positive().max(10_000).nullish(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deliveryWindow: z.string().regex(/^\d{2}-\d{2}$/),
  address: addressSchema.extend({ label: addressSchema.shape.label.default('Casa') }),
  notes: optionalText(300),
})

const orderInclude = { items: true, events: true } satisfies Prisma.OrderInclude

// GET /api/orders
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
    include: orderInclude,
    take: 100,
  })
  res.json({ data: orders.map(serializeOrder) })
})

// GET /api/orders/:id
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  // O userId no filtro impede ver pedido de outra pessoa (responde 404, não 403).
  const order = await prisma.order.findFirst({
    where: { id: String(req.params.id), userId: req.user!.userId },
    include: orderInclude,
  })
  if (!order) throw new HttpError(404, 'Pedido não encontrado')
  res.json({ order: serializeOrder(order) })
})

// POST /api/orders
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const data = parse(createSchema, req.body)
  const userId = req.user!.userId

  const open = await prisma.order.count({
    where: { userId, status: { in: ['pending', 'confirmed', 'preparing', 'delivering'] } },
  })
  if (open >= MAX_OPEN_ORDERS) {
    throw new HttpError(429, 'Você já tem vários pedidos em andamento. Aguarde a entrega para pedir de novo.')
  }

  // Junta itens repetidos do mesmo produto.
  const quantities = new Map<string, number>()
  for (const item of data.items) {
    quantities.set(item.productId, Math.min(MAX_QTY_PER_ITEM, (quantities.get(item.productId) ?? 0) + item.quantity))
  }

  // Preço, nome e unidade vêm sempre do banco: o cliente só informa o que e quanto.
  const products = await prisma.product.findMany({ where: { id: { in: [...quantities.keys()] }, active: true } })
  const unavailable = [...quantities.keys()].filter(id => !products.some(p => p.id === id))
  if (unavailable.length) {
    throw new HttpError(409, 'Alguns produtos do carrinho não estão mais disponíveis.', { unavailable })
  }

  const window = findWindow(await currentSlots(), data.deliveryDate, data.deliveryWindow)
  if (!window?.available) {
    throw new HttpError(409, 'Esse horário de entrega não está mais disponível. Escolha outro.', { slotUnavailable: true })
  }

  const items = products.map(p => ({
    productId: p.id,
    productName: p.name,
    productImage: p.image,
    priceCents: p.priceCents,
    unit: p.unit,
    quantity: quantities.get(p.id)!,
  }))
  const totals = calcTotals(items, data.paymentMethod)

  let changeForCents: number | null = null
  if (data.paymentMethod === 'cash' && data.changeFor != null) {
    changeForCents = toCents(data.changeFor)
    if (changeForCents < totals.totalCents) {
      throw new HttpError(400, 'O valor para troco precisa ser maior que o total do pedido.', {
        fields: { changeFor: 'Valor menor que o total' },
      })
    }
  }

  const isPix = data.paymentMethod === 'pix'
  const status = isPix ? 'pending' : 'confirmed'

  // Estoque e pedido na mesma transação: ou reserva tudo, ou não grava nada.
  const create = (id: string) =>
    prisma.$transaction(async tx => {
      for (const item of items) {
        const reserved = await tx.product.updateMany({
          where: { id: item.productId, active: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        })
        if (reserved.count === 0) {
          throw new HttpError(409, `Estoque insuficiente para "${item.productName}".`, {
            outOfStock: [item.productId],
          })
        }
      }
      return tx.order.create({
        data: {
          id,
          userId,
          ...totals,
          status,
          paymentMethod: data.paymentMethod,
          changeForCents,
          // Código de demonstração: não é um Pix real e não movimenta dinheiro.
          pixCode: isPix ? `PIX-DEMONSTRACAO|${id}|${(totals.totalCents / 100).toFixed(2)}` : null,
          pixExpiresAt: isPix ? new Date(Date.now() + PIX_MINUTES * 60_000) : null,
          deliveryDate: data.deliveryDate,
          deliveryTime: window.label,
          address: data.address,
          notes: data.notes,
          items: { create: items },
          events: { create: { status } },
        },
        include: orderInclude,
      })
    })

  let order: Awaited<ReturnType<typeof create>> | undefined
  for (let attempt = 0; attempt < 3 && !order; attempt++) {
    try {
      order = await create(newOrderId())
    } catch (err) {
      // Código de pedido repetido (raríssimo): sorteia outro.
      const duplicated = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
      if (!duplicated || attempt === 2) throw err
    }
  }

  await audit(req, 'order.created', { entity: 'order', entityId: order!.id })
  res.status(201).json({ order: serializeOrder(order!) })
})

// PATCH /api/orders/:id/cancel
router.patch('/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id)
  const owned = await prisma.order.findFirst({ where: { id, userId: req.user!.userId }, select: { status: true } })
  if (!owned) throw new HttpError(404, 'Pedido não encontrado')
  if (!customerCanCancel(owned.status)) {
    throw new HttpError(409, 'Este pedido já está em separação e não pode mais ser cancelado pelo site.')
  }

  const order = await prisma.$transaction(async tx => {
    const locked = await tx.order.findFirst({ where: { id, userId: req.user!.userId }, select: { status: true } })
    if (!locked || !customerCanCancel(locked.status)) {
      throw new HttpError(409, 'Este pedido não pode mais ser cancelado pelo site.')
    }
    return changeStatus(tx, id, 'cancelled', 'Cancelado pelo cliente')
  })
  await audit(req, 'order.cancelled', { entity: 'order', entityId: id })
  res.json({ order: serializeOrder(order) })
})

// POST /api/orders/:id/pix/simulate — só existe em modo demonstração.
router.post('/:id/pix/simulate', async (req: Request, res: Response): Promise<void> => {
  if (!env.pixSimulation) throw new HttpError(404, 'Rota não encontrada')
  const id = String(req.params.id)

  const order = await prisma.$transaction(async tx => {
    const current = await tx.order.findFirst({ where: { id, userId: req.user!.userId } })
    if (!current) throw new HttpError(404, 'Pedido não encontrado')
    if (current.paymentMethod !== 'pix' || current.status !== 'pending' || current.paymentStatus !== 'pending') {
      throw new HttpError(409, 'Este pedido não está aguardando pagamento.')
    }
    if (current.pixExpiresAt && current.pixExpiresAt < new Date()) {
      throw new HttpError(409, 'O prazo do Pix venceu. Faça um novo pedido.')
    }
    await tx.order.update({ where: { id }, data: { paymentStatus: 'paid' } })
    return changeStatus(tx, id, 'confirmed', 'Pagamento Pix confirmado (demonstração)')
  })
  res.json({ order: serializeOrder(order) })
})

export default router
