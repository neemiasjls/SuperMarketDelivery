import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../data/prisma'
import { HttpError, parse } from '../lib/http'
import { serializeProduct } from '../lib/serialize'

const router = Router()

const slug = z.string().max(80).regex(/^[a-z0-9-]+$/)

const listSchema = z.object({
  q: z.string().max(100).optional(),
  department: slug.optional(),
  category: slug.optional(),
  offer: z.enum(['true']).optional(),
  bestseller: z.enum(['true']).optional(),
  featured: z.enum(['true']).optional(),
  ids: z.string().max(3000).optional(),
  sort: z.enum(['relevance', 'price-asc', 'price-desc', 'name-asc', 'discount']).default('relevance'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

// O catálogo é público e muda pouco: pode ficar um minuto em cache.
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'public, max-age=60')
  next()
})

// GET /api/products
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const query = parse(listSchema, req.query)
  const where: Prisma.ProductWhereInput = { active: true }

  const term = query.q?.trim()
  if (term) {
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { brand: { contains: term, mode: 'insensitive' } },
      { category: { contains: term, mode: 'insensitive' } },
      { tags: { has: term.toLowerCase() } },
    ]
  }
  if (query.department) where.departmentSlug = query.department
  if (query.category) where.categorySlug = query.category
  if (query.offer) where.isOffer = true
  if (query.bestseller) where.isBestSeller = true
  if (query.featured) where.isFeatured = true
  if (query.ids) where.id = { in: query.ids.split(',').map(s => s.trim()).filter(Boolean).slice(0, 100) }

  const skip = (query.page - 1) * query.limit
  const total = await prisma.product.count({ where })
  let rows

  if (query.sort === 'discount') {
    // O percentual é calculado a partir dos preços, então ordena em memória.
    const all = await prisma.product.findMany({ where, take: 1000 })
    const pct = (p: (typeof all)[number]) =>
      p.originalPriceCents && p.originalPriceCents > p.priceCents ? 1 - p.priceCents / p.originalPriceCents : 0
    rows = all.sort((a, b) => pct(b) - pct(a)).slice(skip, skip + query.limit)
  } else {
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      query.sort === 'price-asc' ? [{ priceCents: 'asc' }]
      : query.sort === 'price-desc' ? [{ priceCents: 'desc' }]
      : query.sort === 'name-asc' ? [{ name: 'asc' }]
      : [{ createdAt: 'asc' }]
    rows = await prisma.product.findMany({ where, orderBy: [...orderBy, { id: 'asc' }], skip, take: query.limit })
  }

  res.json({
    data: rows.map(serializeProduct),
    total,
    page: query.page,
    limit: query.limit,
    pages: Math.ceil(total / query.limit),
  })
})

// GET /api/products/:slug
router.get('/:slug', async (req: Request, res: Response): Promise<void> => {
  const parsed = slug.safeParse(req.params.slug)
  const product = parsed.success
    ? await prisma.product.findFirst({ where: { slug: parsed.data, active: true } })
    : null
  if (!product) throw new HttpError(404, 'Produto não encontrado')

  const related = await prisma.product.findMany({
    where: { active: true, categorySlug: product.categorySlug, id: { not: product.id } },
    orderBy: { createdAt: 'asc' },
    take: 6,
  })

  res.json({ product: serializeProduct(product), related: related.map(serializeProduct) })
})

export default router
