import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import {
  ADDRESS, ORIGIN, PASSWORD, adminClient, app, client, orderBody, prisma, product, resetDb, signedUp,
} from './helpers'
import { cancelExpiredPixOrders } from '../src/services/orders'

beforeEach(resetDb)

describe('sessão e conta', () => {
  it('cadastra, guarda a sessão em cookie httpOnly e não devolve token nem hash', async () => {
    const res = await client().post('/api/auth/register', {
      name: "Joana D'Arc", email: 'Joana@Exemplo.test ', password: PASSWORD, phone: '(11) 99999-0000',
    })
    expect(res.status).toBe(201)
    expect(res.body.user).toMatchObject({ name: "Joana D'Arc", email: 'joana@exemplo.test', phone: '11999990000', role: 'customer' })
    expect(JSON.stringify(res.body)).not.toMatch(/token|passwordHash/i)
    const cookie = String(res.headers['set-cookie'])
    expect(cookie).toMatch(/va_session=/)
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/)
  })

  it('recusa senha fraca e e-mail repetido', async () => {
    const weak = await client().post('/api/auth/register', { name: 'Fulano', email: 'a@b.test', password: 'abc12345', phone: '11999990000' })
    expect(weak.status).toBe(400)
    expect(weak.body.fields.password).toBeTruthy()

    const { email } = await signedUp()
    const dup = await client().post('/api/auth/register', { name: 'Fulano', email, password: PASSWORD, phone: '11999990000' })
    expect(dup.status).toBe(409)
  })

  it('ninguém se cadastra como administrador', async () => {
    const res = await client().post('/api/auth/register', {
      name: 'Esperto', email: 'esperto@exemplo.test', password: PASSWORD, phone: '11999990000', role: 'admin',
    })
    expect(res.body.user.role).toBe('customer')
  })

  it('login errado responde igual para e-mail inexistente e senha errada', async () => {
    const { email } = await signedUp()
    const wrongPass = await client().post('/api/auth/login', { email, password: 'Errada@12345' })
    const noUser = await client().post('/api/auth/login', { email: 'ninguem@exemplo.test', password: 'Errada@12345' })
    expect(wrongPass.status).toBe(401)
    expect(noUser.status).toBe(401)
    expect(wrongPass.body).toEqual(noUser.body)
  })

  it('bloqueia a conta depois de 5 senhas erradas, mesmo com a senha certa em seguida', async () => {
    const { email } = await signedUp()
    for (let i = 0; i < 5; i++) await client().post('/api/auth/login', { email, password: 'Errada@12345' })
    const res = await client().post('/api/auth/login', { email, password: PASSWORD })
    expect(res.status).toBe(401)
  })

  it('session informa quem está logado sem nunca dar 401; logout encerra', async () => {
    expect((await client().get('/api/auth/session')).body).toEqual({ user: null, addresses: [] })
    const { c, email } = await signedUp()
    expect((await c.get('/api/auth/session')).body.user.email).toBe(email)
    await c.post('/api/auth/logout')
    expect((await c.get('/api/auth/session')).body.user).toBeNull()
    expect((await c.get('/api/orders')).status).toBe(401)
  })

  it('trocar a senha derruba as sessões de outros aparelhos', async () => {
    const { c, email } = await signedUp()
    const other = client()
    await other.post('/api/auth/login', { email, password: PASSWORD })
    expect((await other.get('/api/orders')).status).toBe(200)

    const changed = await c.post('/api/auth/password', { currentPassword: PASSWORD, newPassword: 'Nova@Senha456' })
    expect(changed.status).toBe(200)
    expect((await other.get('/api/orders')).status).toBe(401)
    expect((await c.get('/api/orders')).status).toBe(200)
  })

  it('token adulterado ou assinado com outra chave não vale', async () => {
    const res = await request(app).get('/api/orders').set('Cookie', 'va_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4In0.')
    expect(res.status).toBe(401)
  })

  it('exporta os dados e exclui a conta (LGPD)', async () => {
    const { c, user } = await signedUp()
    const exported = await c.get('/api/auth/export')
    expect(exported.body.user.id).toBe(user.id)
    expect(JSON.stringify(exported.body)).not.toMatch(/passwordHash/)

    expect((await c.delete('/api/auth/me', { password: 'Errada@12345' })).status).toBe(400)
    expect((await c.delete('/api/auth/me', { password: PASSWORD })).status).toBe(200)
    expect(await prisma.user.count()).toBe(0)
  })
})

describe('proteção contra CSRF', () => {
  it('recusa alteração vinda de outra origem ou sem o cabeçalho do site', async () => {
    const { c } = await signedUp()
    void c
    const foreign = await request(app).post('/api/auth/logout')
      .set('Origin', 'https://site-malicioso.test').set('X-Requested-With', 'XMLHttpRequest')
    expect(foreign.status).toBe(403)
    const noHeader = await request(app).post('/api/auth/logout').set('Origin', ORIGIN)
    expect(noHeader.status).toBe(403)
  })

  it('não libera CORS para outra origem', async () => {
    const res = await request(app).get('/api/store').set('Origin', 'https://site-malicioso.test')
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
})

describe('endereços', () => {
  it('normaliza, torna o primeiro padrão e isola por usuário', async () => {
    const { c } = await signedUp()
    const created = await c.post('/api/addresses', ADDRESS)
    expect(created.status).toBe(201)
    expect(created.body.address).toMatchObject({ street: "Rua D'Ávila", state: 'SP', zipCode: '01234-567', isDefault: true })
    expect(created.body.address.userId).toBeUndefined()

    const id = created.body.address.id
    const { c: intruder } = await signedUp()
    expect((await intruder.patch(`/api/addresses/${id}`, { street: 'Invadida' })).status).toBe(404)
    expect((await intruder.delete(`/api/addresses/${id}`)).status).toBe(404)
    expect((await intruder.get('/api/addresses')).body.data).toEqual([])

    expect((await c.post('/api/addresses', { ...ADDRESS, zipCode: '123' })).status).toBe(400)
    expect((await c.post('/api/addresses', { ...ADDRESS, state: 'XX' })).status).toBe(400)
  })
})

describe('correções da auditoria', () => {
  it('sair invalida o token no servidor', async () => {
    const { c, email } = await signedUp()
    const other = client()
    await other.post('/api/auth/login', { email, password: PASSWORD })
    await c.post('/api/auth/logout')
    expect((await other.get('/api/orders')).status).toBe(401)
  })

  it('atualização parcial não mexe nos campos que não vieram', async () => {
    const { c } = await signedUp()
    const id = (await c.post('/api/addresses', { ...ADDRESS, label: 'Trabalho' })).body.address.id
    const patched = await c.patch(`/api/addresses/${id}`, { number: '77' })
    expect(patched.body.address).toMatchObject({ label: 'Trabalho', number: '77' })

    await prisma.product.create({ data: {
      id: 'p', slug: 'p', name: 'P', description: 'Desc', unit: 'un', priceCents: 1000, stock: 5,
      image: 'https://images.unsplash.com/photo-1', category: 'C', categorySlug: 'c', department: 'D',
      departmentSlug: 'd', tags: ['a'], isOffer: true, isFeatured: true, active: false,
    } })
    const admin = await adminClient()
    const res = await admin.patch('/api/admin/products/p', { stock: 9 })
    expect(res.body.product).toMatchObject({ stock: 9, active: false, isOffer: true, isFeatured: true, tags: ['a'] })
    expect((await admin.patch('/api/admin/products/p', { image: '//evil.example/x.png' })).status).toBe(400)
  })

  it('excluir a conta tira a pessoa da trilha de auditoria', async () => {
    const { c, user } = await signedUp()
    await c.delete('/api/auth/me', { password: PASSWORD })
    expect(await prisma.auditLog.count({ where: { OR: [{ actorId: user.id }, { entityId: user.id }] } })).toBe(0)
  })
})

describe('catálogo', () => {
  it('lista só produtos ativos, com preço em reais e desconto calculado', async () => {
    await product({ id: 'a', priceCents: 750, originalPriceCents: 1000 })
    await product({ id: 'b', priceCents: 500, active: false })
    const res = await client().get('/api/products')
    expect(res.body.total).toBe(1)
    expect(res.body.data[0]).toMatchObject({ id: 'a', price: 7.5, originalPrice: 10, discountPercent: 25 })
    expect((await client().get('/api/products/produto-b')).status).toBe(404)
    expect((await client().get('/api/products?limit=9999')).status).toBe(400)
  })
})

describe('pedidos', () => {
  it('usa o preço do banco e ignora valores enviados pelo cliente', async () => {
    await product({ id: 'a', priceCents: 2000, stock: 10 })
    const { c } = await signedUp()
    const res = await c.post('/api/orders', {
      ...orderBody([{ productId: 'a', quantity: 2, price: 0.01 } as never]),
      total: 0.01, deliveryFee: 0, discount: 999, status: 'delivered', userId: 'outro',
    })
    expect(res.status).toBe(201)
    expect(res.body.order).toMatchObject({
      subtotal: 40, deliveryFee: 9.9, discount: 0, total: 49.9, status: 'confirmed', paymentStatus: 'pending',
    })
    expect(res.body.order.id).toMatch(/^PED-[2-9A-Z]{8}$/)
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'a' } })).stock).toBe(8)
  })

  it('frete grátis a partir de R$ 100', async () => {
    await product({ id: 'a', priceCents: 5000, stock: 10 })
    const { c } = await signedUp()
    const res = await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 2 }]))
    expect(res.body.order).toMatchObject({ subtotal: 100, deliveryFee: 0, total: 100 })
  })

  it('não vende sem estoque nem produto inativo, e não grava nada pela metade', async () => {
    await product({ id: 'a', priceCents: 1000, stock: 5 })
    await product({ id: 'b', priceCents: 1000, stock: 1 })
    await product({ id: 'off', priceCents: 1000, active: false })
    const { c } = await signedUp()

    const noStock = await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 2 }, { productId: 'b', quantity: 2 }]))
    expect(noStock.status).toBe(409)
    expect(noStock.body.outOfStock).toEqual(['b'])
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'a' } })).stock).toBe(5)
    expect(await prisma.order.count()).toBe(0)

    const inactive = await c.post('/api/orders', orderBody([{ productId: 'off', quantity: 1 }]))
    expect(inactive.status).toBe(409)
    expect(inactive.body.unavailable).toEqual(['off'])
  })

  it('dois pedidos simultâneos não vendem o mesmo último item', async () => {
    await product({ id: 'a', priceCents: 1000, stock: 1 })
    const [one, two] = await Promise.all([signedUp(), signedUp()])
    const results = await Promise.all([
      one.c.post('/api/orders', orderBody([{ productId: 'a', quantity: 1 }])),
      two.c.post('/api/orders', orderBody([{ productId: 'a', quantity: 1 }])),
    ])
    expect(results.map(r => r.status).sort()).toEqual([201, 409])
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'a' } })).stock).toBe(0)
  })

  it('valida endereço, horário e quantidade', async () => {
    await product({ id: 'a', priceCents: 1000 })
    const { c } = await signedUp()
    const item = [{ productId: 'a', quantity: 1 }]
    expect((await c.post('/api/orders', orderBody(item, { address: { ...ADDRESS, street: '' } }))).status).toBe(400)
    expect((await c.post('/api/orders', orderBody(item, { deliveryDate: '2020-01-01' }))).status).toBe(409)
    expect((await c.post('/api/orders', orderBody(item, { paymentMethod: 'credit' }))).status).toBe(400)
    expect((await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 0 }]))).status).toBe(400)
    expect((await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 1.5 }]))).status).toBe(400)
    expect((await c.post('/api/orders', orderBody(item, { paymentMethod: 'cash', changeFor: 5 }))).status).toBe(400)
  })

  it('um cliente não vê nem cancela pedido de outro', async () => {
    await product({ id: 'a', priceCents: 1000 })
    const { c } = await signedUp()
    const id = (await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 1 }]))).body.order.id
    const { c: intruder } = await signedUp()
    expect((await intruder.get(`/api/orders/${id}`)).status).toBe(404)
    expect((await intruder.patch(`/api/orders/${id}/cancel`)).status).toBe(404)
    expect((await intruder.post(`/api/orders/${id}/pix/simulate`)).status).toBe(404)
    expect((await intruder.get('/api/orders')).body.data).toEqual([])
  })

  it('cancelar devolve o estoque uma única vez', async () => {
    await product({ id: 'a', priceCents: 1000, stock: 5 })
    const { c } = await signedUp()
    const id = (await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 3 }]))).body.order.id
    const results = await Promise.all([c.patch(`/api/orders/${id}/cancel`), c.patch(`/api/orders/${id}/cancel`)])
    expect(results.map(r => r.status).sort()).toEqual([200, 409])
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'a' } })).stock).toBe(5)
  })

  it('Pix: nasce aguardando pagamento com 5% de desconto, confirma na simulação e expira', async () => {
    await product({ id: 'a', priceCents: 10000, stock: 5 })
    const { c } = await signedUp()
    const created = await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 1 }], { paymentMethod: 'pix' }))
    expect(created.body.order).toMatchObject({ status: 'pending', discount: 5, total: 95 })
    expect(created.body.order.pix.code).toContain('DEMONSTRACAO')

    const paid = await c.post(`/api/orders/${created.body.order.id}/pix/simulate`)
    expect(paid.body.order).toMatchObject({ status: 'confirmed', paymentStatus: 'paid', pix: null })
    expect((await c.post(`/api/orders/${created.body.order.id}/pix/simulate`)).status).toBe(409)

    const second = await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 2 }], { paymentMethod: 'pix' }))
    await prisma.order.update({ where: { id: second.body.order.id }, data: { pixExpiresAt: new Date(Date.now() - 1000) } })
    expect((await c.post(`/api/orders/${second.body.order.id}/pix/simulate`)).status).toBe(409)
    expect(await cancelExpiredPixOrders()).toBe(1)
    expect((await c.get(`/api/orders/${second.body.order.id}`)).body.order.status).toBe('cancelled')
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'a' } })).stock).toBe(4)
  })
})

describe('painel administrativo', () => {
  it('cliente comum e visitante não entram', async () => {
    const { c } = await signedUp()
    for (const path of ['/api/admin/stats', '/api/admin/orders', '/api/admin/products']) {
      expect((await c.get(path)).status).toBe(404)
      expect((await client().get(path)).status).toBe(401)
    }
    expect((await c.post('/api/admin/products', {})).status).toBe(404)
    expect((await c.patch('/api/admin/orders/x/status', { status: 'delivered' })).status).toBe(404)
  })

  it('perder o papel de admin vale na hora, sem esperar o cookie vencer', async () => {
    const admin = await adminClient()
    expect((await admin.get('/api/admin/stats')).status).toBe(200)
    await prisma.user.updateMany({ where: { role: 'admin' }, data: { role: 'customer' } })
    expect((await admin.get('/api/admin/stats')).status).toBe(404)
  })

  it('avança o pedido pelo caminho certo, registra auditoria e recebe na entrega', async () => {
    await product({ id: 'a', priceCents: 1000, stock: 5 })
    const { c } = await signedUp()
    const id = (await c.post('/api/orders', orderBody([{ productId: 'a', quantity: 2 }]))).body.order.id
    const admin = await adminClient()

    expect((await admin.patch(`/api/admin/orders/${id}/status`, { status: 'delivered' })).status).toBe(409)
    for (const status of ['preparing', 'delivering', 'delivered']) {
      expect((await admin.patch(`/api/admin/orders/${id}/status`, { status })).status).toBe(200)
    }
    const order = (await admin.get(`/api/admin/orders/${id}`)).body.order
    expect(order).toMatchObject({ status: 'delivered', paymentStatus: 'paid', nextStatuses: [] })
    expect(order.events.map((e: { status: string }) => e.status)).toEqual(['confirmed', 'preparing', 'delivering', 'delivered'])
    expect(order.customer.email).toBeTruthy()
    expect(await prisma.auditLog.count({ where: { action: 'admin.order.status' } })).toBe(3)
    expect((await c.patch(`/api/orders/${id}/cancel`)).status).toBe(409)
  })

  it('cria, edita e retira produto, validando preço, slug e imagem', async () => {
    const admin = await adminClient()
    const base = {
      slug: 'cafe-500g', name: 'Café 500g', description: 'Café torrado e moído', price: 18.9, originalPrice: 22.9,
      unit: 'un', image: 'https://images.unsplash.com/photo-123', category: 'Cafés', categorySlug: 'cafes',
      department: 'Mercearia', departmentSlug: 'mercearia', stock: 30, tags: ['Café'],
    }
    const created = await admin.post('/api/admin/products', base)
    expect(created.status).toBe(201)
    expect(created.body.product).toMatchObject({ price: 18.9, originalPrice: 22.9, discountPercent: 17, active: true, tags: ['café'] })
    const id = created.body.product.id

    expect((await admin.post('/api/admin/products', base)).status).toBe(409)
    expect((await admin.post('/api/admin/products', { ...base, slug: 'x', image: 'https://evil.test/a.png' })).status).toBe(400)
    expect((await admin.post('/api/admin/products', { ...base, slug: 'y', image: 'javascript:alert(1)' })).status).toBe(400)
    expect((await admin.post('/api/admin/products', { ...base, slug: 'z', price: -1 })).status).toBe(400)
    expect((await admin.patch(`/api/admin/products/${id}`, { originalPrice: 10 })).status).toBe(400)

    const updated = await admin.patch(`/api/admin/products/${id}`, { price: 15.5, stock: 3 })
    expect(updated.body.product).toMatchObject({ price: 15.5, stock: 3 })
    expect((await admin.get('/api/admin/stats')).body.lowStock).toHaveLength(1)

    expect((await admin.delete(`/api/admin/products/${id}`)).status).toBe(200)
    expect((await client().get('/api/products/cafe-500g')).status).toBe(404)
  })
})

describe('respostas de erro', () => {
  it('não vazam detalhes internos e trazem cabeçalhos de segurança', async () => {
    const bad = await request(app).post('/api/auth/login').set('Origin', ORIGIN)
      .set('X-Requested-With', 'XMLHttpRequest').set('Content-Type', 'application/json').send('{invalido')
    expect(bad.status).toBe(400)
    expect(bad.body).toEqual({ error: 'JSON inválido' })

    const res = await request(app).get('/api/rota-que-nao-existe')
    expect(res.status).toBe(404)
    expect(res.headers['x-powered-by']).toBeUndefined()
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['content-security-policy']).toContain("default-src 'none'")

    const health = await request(app).get('/api/health')
    expect(health.body).toEqual({ status: 'ok' })
  })
})
