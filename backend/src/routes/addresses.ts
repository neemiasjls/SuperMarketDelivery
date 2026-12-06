import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../data/prisma'
import { requireAuth } from '../middleware/auth'
import { HttpError, parse } from '../lib/http'
import { addressFields } from '../domain/address'

const router = Router()
router.use(requireAuth)

const MAX_ADDRESSES_PER_USER = 10

// Padrões só na criação: na atualização, campo ausente fica como está.
const baseSchema = z.object({ ...addressFields, isDefault: z.boolean().optional() })
const createSchema = baseSchema.extend({ label: addressFields.label.default('Casa') })
const updateSchema = baseSchema.partial()

const publicAddress = <T extends { userId: string }>({ userId: _u, ...rest }: T) => rest

// GET /api/addresses
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user!.userId },
    orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
  })
  res.json({ data: addresses.map(publicAddress) })
})

// POST /api/addresses
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const data = parse(createSchema, req.body)
  const userId = req.user!.userId

  const address = await prisma.$transaction(async tx => {
    const count = await tx.address.count({ where: { userId } })
    if (count >= MAX_ADDRESSES_PER_USER) {
      throw new HttpError(400, `Limite de ${MAX_ADDRESSES_PER_USER} endereços atingido`)
    }
    // O primeiro endereço já nasce como padrão.
    const makeDefault = data.isDefault === true || count === 0
    if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } })
    return tx.address.create({ data: { ...data, userId, isDefault: makeDefault } })
  })

  res.status(201).json({ address: publicAddress(address) })
})

// PATCH /api/addresses/:id
router.patch('/:id', async (req: Request, res: Response): Promise<void> => {
  const data = parse(updateSchema, req.body)
  const userId = req.user!.userId
  const id = String(req.params.id)

  const address = await prisma.$transaction(async tx => {
    // O userId no filtro impede alterar endereço de outra pessoa.
    const current = await tx.address.findFirst({ where: { id, userId } })
    if (!current) throw new HttpError(404, 'Endereço não encontrado')
    if (data.isDefault === true) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } })
    return tx.address.update({ where: { id }, data })
  })

  res.json({ address: publicAddress(address) })
})

// DELETE /api/addresses/:id
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const result = await prisma.address.deleteMany({
    where: { id: String(req.params.id), userId: req.user!.userId },
  })
  if (result.count === 0) throw new HttpError(404, 'Endereço não encontrado')
  res.json({ message: 'Endereço removido' })
})

export default router
