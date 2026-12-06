import { Router, Request, Response } from 'express'
import { randomBytes } from 'crypto'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../data/prisma'
import { requireAuth, readSession, startSession, endSession } from '../middleware/auth'
import { HttpError, parse, text } from '../lib/http'
import { serializeUser, serializeOrder } from '../lib/serialize'
import { audit } from '../lib/audit'

const router = Router()

const BCRYPT_COST = 12
const MAX_FAILED_LOGINS = 5
const LOCK_MINUTES = 15
// Hash usado quando o e-mail não existe, para o tempo de resposta ser o mesmo.
const DUMMY_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), BCRYPT_COST)

const email = z
  .string()
  .max(254)
  .transform(v => v.trim().toLowerCase())
  .pipe(z.string().regex(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/, 'E-mail inválido'))

const strongPassword = z
  .string()
  .min(8, 'A senha precisa ter ao menos 8 caracteres')
  .max(128, 'Senha muito longa')
  .refine(
    p => /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p),
    'Use maiúscula, minúscula, número e caractere especial',
  )

const phone = z
  .string()
  .max(30)
  .transform(v => v.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/, 'Telefone inválido'))

const registerSchema = z.object({ name: text(100, 3), email, password: strongPassword, phone })
const loginSchema = z.object({ email, password: z.string().min(1).max(128) })
const profileSchema = z.object({ name: text(100, 3).optional(), phone: phone.optional() })
const passwordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: strongPassword })
const deleteSchema = z.object({ password: z.string().min(1).max(128) })

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const data = parse(registerSchema, req.body)

  const exists = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } })
  if (exists) {
    throw new HttpError(409, 'Não foi possível criar a conta com esses dados. Se você já tem cadastro, entre com seu e-mail.')
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_COST)
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, phone: data.phone, passwordHash },
  })

  startSession(res, user)
  await audit(req, 'auth.register', { actorId: user.id })
  res.status(201).json({ user: serializeUser(user) })
})

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const data = parse(loginSchema, req.body)
  const invalid = new HttpError(401, 'E-mail ou senha incorretos.')

  const user = await prisma.user.findUnique({ where: { email: data.email } })
  const locked = !!user?.lockedUntil && user.lockedUntil > new Date()
  const valid = await bcrypt.compare(data.password, user?.passwordHash ?? DUMMY_HASH)

  // Conta bloqueada responde igual a senha errada: não revela que o e-mail existe.
  if (!user || locked || !valid) {
    if (user && !locked) {
      const failed = user.failedLogins + 1
      const lock = failed >= MAX_FAILED_LOGINS
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins: lock ? 0 : failed,
          lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        },
      })
      if (lock) await audit(req, 'auth.locked', { actorId: user.id })
    }
    throw invalid
  }

  if (user.failedLogins > 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } })
  }

  startSession(res, user)
  await audit(req, 'auth.login', { actorId: user.id })
  res.json({ user: serializeUser(user) })
})

// POST /api/auth/logout
// Sair invalida o token no servidor (em todos os aparelhos), não só apaga o cookie.
router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const session = await readSession(req)
  if (session) {
    await prisma.user.update({ where: { id: session.userId }, data: { tokenVersion: { increment: 1 } } })
  }
  endSession(res)
  res.json({ message: 'Sessão encerrada' })
})

// GET /api/auth/session — nunca responde 401: o site usa para saber se há alguém logado.
router.get('/session', async (req: Request, res: Response): Promise<void> => {
  const session = await readSession(req)
  if (!session) {
    res.json({ user: null, addresses: [] })
    return
  }
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.userId },
    include: { addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] } },
  })
  res.json({ user: serializeUser(user), addresses: user.addresses.map(({ userId: _u, ...a }) => a) })
})

// GET /api/auth/me
router.get('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.userId },
    include: { addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] } },
  })
  res.json({ user: serializeUser(user), addresses: user.addresses.map(({ userId: _u, ...a }) => a) })
})

// PATCH /api/auth/me
router.patch('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const data = parse(profileSchema, req.body)
  const user = await prisma.user.update({ where: { id: req.user!.userId }, data })
  res.json({ user: serializeUser(user) })
})

// POST /api/auth/password — troca a senha e derruba as sessões dos outros aparelhos.
router.post('/password', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const data = parse(passwordSchema, req.body)
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } })

  if (!(await bcrypt.compare(data.currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Senha atual incorreta.', { fields: { currentPassword: 'Senha atual incorreta' } })
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(data.newPassword, BCRYPT_COST), tokenVersion: { increment: 1 } },
  })
  startSession(res, updated)
  await audit(req, 'auth.password_changed')
  res.json({ message: 'Senha alterada' })
})

// GET /api/auth/export — LGPD: cópia dos dados que a loja guarda sobre a pessoa.
router.get('/export', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.userId },
    include: {
      addresses: true,
      orders: { include: { items: true, events: true }, orderBy: { createdAt: 'desc' } },
    },
  })
  await audit(req, 'account.export')
  res.setHeader('Content-Disposition', 'attachment; filename="meus-dados.json"')
  res.json({
    exportedAt: new Date(),
    user: { ...serializeUser(user), createdAt: user.createdAt },
    addresses: user.addresses.map(({ userId: _u, ...a }) => a),
    orders: user.orders.map(serializeOrder),
  })
})

// DELETE /api/auth/me — LGPD: apaga a conta, os endereços e o histórico de pedidos.
router.delete('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const data = parse(deleteSchema, req.body)
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } })

  if (!(await bcrypt.compare(data.password, user.passwordHash))) {
    throw new HttpError(400, 'Senha incorreta.', { fields: { password: 'Senha incorreta' } })
  }
  if (user.role === 'admin') {
    throw new HttpError(400, 'A conta de administrador não pode ser excluída pelo site.')
  }
  const open = await prisma.order.count({
    where: { userId: user.id, status: { in: ['pending', 'confirmed', 'preparing', 'delivering'] } },
  })
  if (open > 0) {
    throw new HttpError(409, 'Você tem pedido em andamento. Aguarde a entrega ou cancele antes de excluir a conta.')
  }

  await prisma.$transaction([
    // A trilha de auditoria fica, mas sem ligação com a pessoa.
    prisma.auditLog.updateMany({ where: { actorId: user.id }, data: { actorId: null, ip: null } }),
    prisma.user.delete({ where: { id: user.id } }),
  ])
  endSession(res)
  await prisma.auditLog.create({ data: { action: 'account.deleted' } })
  res.json({ message: 'Conta excluída' })
})

export default router
