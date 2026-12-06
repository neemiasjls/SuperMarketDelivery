// Popula o catálogo e, se configurado, cria o usuário administrador.
// Uso: npm run seed            (não altera produtos que já existem)
//      npm run seed -- --reset (regrava preço, estoque e dados do catálogo inicial)
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { createPrismaClient } from '../src/data/prisma'
import { catalog } from './catalog'

const prisma = createPrismaClient()
const reset = process.argv.includes('--reset')
const cents = (reais: number) => Math.round(reais * 100)

async function seedCatalog(): Promise<void> {
  const base = Date.now() - catalog.length * 1000
  let created = 0
  let updated = 0

  for (const [index, p] of catalog.entries()) {
    const data = {
      slug: p.slug,
      name: p.name,
      description: p.description,
      priceCents: cents(p.price),
      originalPriceCents: p.originalPrice ? cents(p.originalPrice) : null,
      unit: p.unit,
      weight: p.weight ?? null,
      image: p.image,
      category: p.category,
      categorySlug: p.categorySlug,
      department: p.department,
      departmentSlug: p.departmentSlug,
      isOffer: p.isOffer,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      stock: p.stock,
      brand: p.brand ?? null,
      tags: p.tags.map(t => t.toLowerCase()),
    }
    const exists = await prisma.product.findUnique({ where: { id: p.id }, select: { id: true } })
    if (!exists) {
      // createdAt crescente mantém a ordem do catálogo na vitrine.
      await prisma.product.create({ data: { id: p.id, ...data, createdAt: new Date(base + index * 1000) } })
      created++
    } else if (reset) {
      await prisma.product.update({ where: { id: p.id }, data })
      updated++
    }
  }
  console.log(`Catálogo: ${created} produto(s) criado(s), ${updated} atualizado(s).`)
}

async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) {
    console.log('Admin: defina ADMIN_EMAIL e ADMIN_PASSWORD no .env para criar o administrador.')
    return
  }
  if (password.length < 12) {
    console.error('Admin: ADMIN_PASSWORD precisa ter ao menos 12 caracteres.')
    process.exitCode = 1
    return
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    // Não troca a senha de quem já existe: só garante o papel de administrador.
    if (existing.role !== 'admin') await prisma.user.update({ where: { email }, data: { role: 'admin' } })
    console.log('Admin: usuário já existia; papel de administrador garantido.')
    return
  }

  await prisma.user.create({
    data: {
      name: process.env.ADMIN_NAME?.trim() || 'Administrador',
      email,
      phone: '0000000000',
      role: 'admin',
      passwordHash: await bcrypt.hash(password, 12),
    },
  })
  console.log('Admin: administrador criado.')
}

seedCatalog()
  .then(seedAdmin)
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
