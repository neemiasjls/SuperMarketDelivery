import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app'
import { prisma } from '../src/data/prisma'
import { buildSlots } from '../src/domain/delivery'

export const app = createApp()
export { prisma }

export const ORIGIN = 'http://localhost:5175'
export const PASSWORD = 'Senha@Forte123'

export async function resetDb(): Promise<void> {
  // Trava: só apaga se a conexão estiver mesmo no schema de testes.
  const [{ current_schema: schema }] = await prisma.$queryRaw<{ current_schema: string }[]>`SELECT current_schema()`
  if (schema !== 'vitest') throw new Error(`resetDb recusado: schema atual é "${schema}", esperado "vitest"`)
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "audit_logs", "order_events", "order_items", "orders", "addresses", "users", "products" CASCADE',
  )
}

// Cliente que guarda cookies e envia os cabeçalhos que o site envia.
export function client() {
  const agent = request.agent(app)
  const send = (method: 'post' | 'patch' | 'delete', url: string, body?: object) =>
    agent[method](url).set('Origin', ORIGIN).set('X-Requested-With', 'XMLHttpRequest').send(body)
  return {
    get: (url: string) => agent.get(url),
    post: (url: string, body?: object) => send('post', url, body),
    patch: (url: string, body?: object) => send('patch', url, body),
    delete: (url: string, body?: object) => send('delete', url, body),
  }
}

let counter = 0
export async function signedUp(overrides: { email?: string } = {}) {
  const c = client()
  const email = overrides.email ?? `cliente${++counter}@exemplo.test`
  const res = await c.post('/api/auth/register', { name: 'Cliente Teste', email, password: PASSWORD, phone: '11999990000' })
  if (res.status !== 201) throw new Error(`cadastro falhou: ${res.status} ${JSON.stringify(res.body)}`)
  return { c, email, user: res.body.user as { id: string } }
}

export async function adminClient() {
  const email = `admin${++counter}@exemplo.test`
  await prisma.user.create({
    data: { name: 'Admin', email, phone: '11999990000', role: 'admin', passwordHash: await bcrypt.hash(PASSWORD, 4) },
  })
  const c = client()
  const res = await c.post('/api/auth/login', { email, password: PASSWORD })
  if (res.status !== 200) throw new Error(`login admin falhou: ${res.status}`)
  return c
}

export async function product(data: { id: string; priceCents: number; stock?: number; active?: boolean; originalPriceCents?: number }) {
  return prisma.product.create({
    data: {
      slug: `produto-${data.id}`, name: `Produto ${data.id}`, description: 'Descrição', unit: 'un',
      image: 'https://images.unsplash.com/photo-1', category: 'Frutas', categorySlug: 'frutas',
      department: 'Hortifruti', departmentSlug: 'hortifruti', tags: ['teste'], stock: 10, ...data,
    },
  })
}

export const ADDRESS = {
  label: 'Casa', street: "Rua D'Ávila", number: '100', neighborhood: 'Vila Aurora',
  city: 'São Paulo', state: 'sp', zipCode: '01234567',
}

// Primeira janela de entrega livre a partir de amanhã (independe da hora em que o teste roda).
export function slot() {
  const day = buildSlots(new Date())[1]
  return { deliveryDate: day.date, deliveryWindow: day.windows[0].id, label: day.windows[0].label }
}

export function orderBody(items: { productId: string; quantity: number }[], extra: object = {}) {
  const s = slot()
  return {
    items, paymentMethod: 'card_delivery', deliveryDate: s.deliveryDate, deliveryWindow: s.deliveryWindow,
    address: ADDRESS, ...extra,
  }
}
