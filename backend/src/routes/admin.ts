import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../data/prisma'
import { env } from '../config/env'
import { requireAdmin } from '../middleware/auth'
import { HttpError, parse, text, optionalText } from '../lib/http'
import { toCents, toReais } from '../lib/money'
import { serializeAdminProduct, serializeOrder, serializeUser } from '../lib/serialize'
import { audit } from '../lib/audit'
import { ORDER_STATUSES, nextStatuses } from '../domain/orderStatus'
import { localNow } from '../domain/delivery'
import { changeStatus } from '../services/orders'

const router = Router()
// Tudo aqui exige sessão de administrador, conferida no banco a cada requisição.
router.use(requireAdmin)

const LOW_STOCK = 5
const page = z.coerce.number().int().min(1).max(10_000).default(1)
const limit = z.coerce.number().int().min(1).max(100).default(20)
const slug = z.string().max(80).regex(/^[a-z0-9-]+$/, 'Use letras minúsculas, números e hífen')

const adminOrderInclude = {
  items: true,
  events: true,
  user: { select: { id: true, name: true, email: true, phone: true, role: true } },
} satisfies Prisma.OrderInclude

type AdminOrder = Prisma.OrderGetPayload<{ include: typeof adminOrderInclude }>
const serializeAdminOrder = (o: AdminOrder) => ({
  ...serializeOrder(o),
  customer: serializeUser(o.user),
  nextStatuses: nextStatuses(o.status),
})

// GET /api/admin/stats
router.get('/stats', async (_req: Request, res: Response): Promise<void> => {
  const now = localNow(new Date())
  // Meia-noite de hoje no horário de Brasília (UTC-3).
  const startOfToday = new Date(Date.UTC(now.year, now.month - 1, now.day, 3))
  const weekAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000)
  const valid: Prisma.OrderWhereInput = { status: { not: 'cancelled' } }

  const [today, week, byStatus, lowStock, products, customers] = await Promise.all([
    prisma.order.aggregate({ where: { ...valid, createdAt: { gte: startOfToday } }, _count: true, _sum: { totalCents: true } }),
    prisma.order.aggregate({ where: { ...valid, createdAt: { gte: weekAgo } }, _count: true, _sum: { totalCents: true } }),
    prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.product.findMany({ where: { active: true, stock: { lte: LOW_STOCK } }, orderBy: { stock: 'asc' }, take: 20 }),
    prisma.product.count({ where: { active: true } }),
    prisma.user.count({ where: { role: 'customer' } }),
  ])

  res.json({
    today: { orders: today._count, revenue: toReais(today._sum.totalCents ?? 0) },
    week: { orders: week._count, revenue: toReais(week._sum.totalCents ?? 0) },
    byStatus: Object.fromEntries(ORDER_STATUSES.map(s => [s, byStatus.find(g => g.status === s)?._count._all ?? 0])),
    lowStock: lowStock.map(serializeAdminProduct),
    products,
    customers,
  })
})

// ── Pedidos ───────────────────────────────────────────────────────────────────
const orderListSchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]).optional(),
  q: z.string().max(100).optional(),
  page,
  limit,
})

router.get('/orders', async (req: Request, res: Response): Promise<void> => {
  const query = parse(orderListSchema, req.query)
  const where: Prisma.OrderWhereInput = {}
  if (query.status) where.status = query.status as Prisma.OrderWhereInput['status']
  const term = query.q?.trim()
  if (term) {
    where.OR = [
      { id: { contains: term.toUpperCase() } },
      { user: { name: { contains: term, mode: 'insensitive' } } },
      { user: { email: { contains: term, mode: 'insensitive' } } },
    ]
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: adminOrderInclude,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ])
  res.json({
    data: orders.map(serializeAdminOrder),
    total, page: query.page, limit: query.limit, pages: Math.ceil(total / query.limit),
  })
})

router.get('/orders/:id', async (req: Request, res: Response): Promise<void> => {
  const order = await prisma.order.findUnique({ where: { id: String(req.params.id) }, include: adminOrderInclude })
  if (!order) throw new HttpError(404, 'Pedido não encontrado')
  res.json({ order: serializeAdminOrder(order) })
})

const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]),
  note: optionalText(200),
})

router.patch('/orders/:id/status', async (req: Request, res: Response): Promise<void> => {
  const data = parse(statusSchema, req.body)
  const id = String(req.params.id)
  const to = data.status as (typeof ORDER_STATUSES)[number]

  await prisma.$transaction(tx => changeStatus(tx, id, to, data.note))
  await audit(req, 'admin.order.status', { entity: 'order', entityId: id, meta: { to } })

  const order = await prisma.order.findUniqueOrThrow({ where: { id }, include: adminOrderInclude })
  res.json({ order: serializeAdminOrder(order) })
})

// ── Produtos ──────────────────────────────────────────────────────────────────
// Imagem: caminho do próprio site ou HTTPS em host autorizado (evita apontar para qualquer servidor).
const image = z.string().max(500).refine(value => {
  if (/^\/(?!\/)[A-Za-z0-9/_.-]+$/.test(value) && !value.includes('..')) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && env.imageHosts.includes(url.hostname.toLowerCase())
  } catch {
    return false
  }
}, `Use uma imagem de: ${env.imageHosts.join(', ')}`)

const money = z.number().positive().max(100_000)

const productFields = {
  slug,
  name: text(120, 2),
  description: text(1000, 2),
  price: money,
  originalPrice: money.nullish(),
  unit: text(20),
  weight: optionalText(30),
  image,
  category: text(60),
  categorySlug: slug,
  department: text(60),
  departmentSlug: slug,
  isOffer: z.boolean(),
  isBestSeller: z.boolean(),
  isFeatured: z.boolean(),
  stock: z.number().int().min(0).max(100_000),
  brand: optionalText(60),
  tags: z.array(text(30).transform(t => t.toLowerCase())).max(15),
  active: z.boolean(),
}
// Padrões só na criação: na atualização, campo ausente fica como está.
const productCreateSchema = z.object({
  ...productFields,
  isOffer: productFields.isOffer.default(false),
  isBestSeller: productFields.isBestSeller.default(false),
  isFeatured: productFields.isFeatured.default(false),
  tags: productFields.tags.default([]),
  active: productFields.active.default(true),
})
const productUpdateSchema = z.object(productFields).partial()

type ProductInput = z.infer<typeof productUpdateSchema>

function toProductData({ price, originalPrice, ...rest }: ProductInput) {
  const data: Prisma.ProductUpdateInput = { ...rest }
  if (price !== undefined) data.priceCents = toCents(price)
  if (originalPrice !== undefined) data.originalPriceCents = originalPrice == null ? null : toCents(originalPrice)
  return data
}

function assertPrices(priceCents: number, originalPriceCents: number | null | undefined) {
  if (originalPriceCents != null && originalPriceCents <= priceCents) {
    throw new HttpError(400, 'O preço "de" precisa ser maior que o preço atual.', {
      fields: { originalPrice: 'Precisa ser maior que o preço' },
    })
  }
}

function slugTaken(err: unknown): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    throw new HttpError(409, 'Já existe um produto com esse endereço (slug).', { fields: { slug: 'Já está em uso' } })
  }
  throw err
}

const productListSchema = z.object({
  q: z.string().max(100).optional(),
  status: z.enum(['active', 'inactive', 'low-stock']).optional(),
  page,
  limit,
})

router.get('/products', async (req: Request, res: Response): Promise<void> => {
  const query = parse(productListSchema, req.query)
  const where: Prisma.ProductWhereInput = {}
  if (query.status === 'active') where.active = true
  if (query.status === 'inactive') where.active = false
  if (query.status === 'low-stock') Object.assign(where, { active: true, stock: { lte: LOW_STOCK } })
  const term = query.q?.trim()
  if (term) {
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { brand: { contains: term, mode: 'insensitive' } },
      { slug: { contains: term.toLowerCase() } },
    ]
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ])
  res.json({
    data: products.map(serializeAdminProduct),
    total, page: query.page, limit: query.limit, pages: Math.ceil(total / query.limit),
  })
})

router.get('/products/:id', async (req: Request, res: Response): Promise<void> => {
  const product = await prisma.product.findUnique({ where: { id: String(req.params.id) } })
  if (!product) throw new HttpError(404, 'Produto não encontrado')
  res.json({ product: serializeAdminProduct(product) })
})

router.post('/products', async (req: Request, res: Response): Promise<void> => {
  const input = parse(productCreateSchema, req.body)
  const data = toProductData(input) as Prisma.ProductCreateInput
  assertPrices(data.priceCents, data.originalPriceCents)

  const product = await prisma.product.create({ data }).catch(slugTaken)
  await audit(req, 'admin.product.created', { entity: 'product', entityId: product.id })
  res.status(201).json({ product: serializeAdminProduct(product) })
})

router.patch('/products/:id', async (req: Request, res: Response): Promise<void> => {
  const input = parse(productUpdateSchema, req.body)
  const id = String(req.params.id)
  const current = await prisma.product.findUnique({ where: { id } })
  if (!current) throw new HttpError(404, 'Produto não encontrado')

  const data = toProductData(input)
  assertPrices(
    (data.priceCents as number | undefined) ?? current.priceCents,
    data.originalPriceCents === undefined ? current.originalPriceCents : (data.originalPriceCents as number | null),
  )

  const product = await prisma.product.update({ where: { id }, data }).catch(slugTaken)
  await audit(req, 'admin.product.updated', { entity: 'product', entityId: id, meta: { fields: Object.keys(input) } })
  res.json({ product: serializeAdminProduct(product) })
})

// Retirar da loja não apaga: pedidos antigos continuam apontando para o produto.
router.delete('/products/:id', async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id)
  const result = await prisma.product.updateMany({ where: { id }, data: { active: false } })
  if (result.count === 0) throw new HttpError(404, 'Produto não encontrado')
  await audit(req, 'admin.product.deactivated', { entity: 'product', entityId: id })
  res.json({ message: 'Produto retirado da loja' })
})

export default router
