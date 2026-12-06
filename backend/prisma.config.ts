import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Configuração da linha de comando do Prisma (migrations e seed).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
})
