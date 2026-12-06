import { PrismaClient } from '@prisma/client'

// Uma única conexão por processo. Em desenvolvimento o servidor reinicia a cada
// alteração; guardar o cliente em globalThis evita abrir um pool novo a cada vez.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
