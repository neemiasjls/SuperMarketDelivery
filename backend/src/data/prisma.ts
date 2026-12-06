import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

// O schema do Postgres vem do parâmetro ?schema= da DATABASE_URL (os testes usam um schema à parte).
export function createPrismaClient(connectionString = process.env.DATABASE_URL ?? ''): PrismaClient {
  let schema: string | undefined
  try {
    schema = new URL(connectionString).searchParams.get('schema') ?? undefined
  } catch {
    schema = undefined
  }
  // search_path garante que consultas escritas à mão ($queryRaw) também usem esse schema.
  const options = schema ? `-c search_path="${schema.replace(/[^A-Za-z0-9_]/g, "")}"` : undefined
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, options }, { schema }) })
}

// Uma única conexão por processo. Em desenvolvimento o servidor reinicia a cada
// alteração; guardar o cliente em globalThis evita abrir um pool novo a cada vez.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
