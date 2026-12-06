import 'dotenv/config'
import { z } from 'zod'

const bool = z
  .enum(['true', 'false'])
  .optional()
  .transform(v => (v === undefined ? undefined : v === 'true'))

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5002),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL não definido'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET precisa ter ao menos 32 caracteres'),
  // Origens do site autorizadas a chamar a API (separadas por vírgula).
  FRONTEND_URL: z.string().default('http://localhost:5175'),
  BODY_LIMIT: z.string().default('100kb'),
  // Número exato de proxies entre o visitante e a API. O padrão 1 é o servidor do
  // site, que repassa /api. Um valor maior que o real deixa o IP ser forjado.
  TRUST_PROXY: z.string().default('1'),
  COOKIE_SECURE: bool,
  PIX_SIMULATION: bool,
  IMAGE_HOSTS: z.string().default('images.unsplash.com'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const problems = parsed.error.issues.map(i => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
  console.error(`[FATAL] Configuração inválida. Revise o arquivo .env:\n${problems}`)
  process.exit(1)
}

const raw = parsed.data
const isProd = raw.NODE_ENV === 'production'

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProd,
  isTest: raw.NODE_ENV === 'test',
  port: raw.PORT,
  jwtSecret: raw.JWT_SECRET,
  allowedOrigins: raw.FRONTEND_URL.split(',').map(o => o.trim().replace(/\/$/, '')).filter(Boolean),
  bodyLimit: raw.BODY_LIMIT,
  trustProxy: /^\d+$/.test(raw.TRUST_PROXY) ? Number(raw.TRUST_PROXY) : raw.TRUST_PROXY,
  // Em produção o cookie de sessão só trafega por HTTPS.
  cookieSecure: raw.COOKIE_SECURE ?? isProd,
  // O Pix é de demonstração: em produção só fica ativo se for ligado de propósito.
  pixSimulation: raw.PIX_SIMULATION ?? !isProd,
  imageHosts: raw.IMAGE_HOSTS.split(',').map(h => h.trim().toLowerCase()).filter(Boolean),
}
