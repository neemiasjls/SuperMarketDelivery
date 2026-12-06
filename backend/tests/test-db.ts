import 'dotenv/config'

// Os testes usam o mesmo Postgres do desenvolvimento, mas em um schema separado
// ("vitest"), para nunca tocar nos dados reais.
export function testDatabaseUrl(): string {
  const base = process.env.DATABASE_URL
  if (!base) throw new Error('DATABASE_URL não definido: os testes precisam do banco local no ar.')
  const url = new URL(base)
  url.searchParams.set('schema', 'vitest')
  return url.toString()
}
