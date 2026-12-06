import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'

import { env } from './config/env'
import { prisma } from './data/prisma'
import { csrfGuard, noStore, requestContext } from './middleware/security'
import { errorHandler, notFound } from './middleware/error'
import authRoutes from './routes/auth'
import productRoutes from './routes/products'
import orderRoutes from './routes/orders'
import addressRoutes from './routes/addresses'
import storeRoutes from './routes/store'
import adminRoutes from './routes/admin'

const FIFTEEN_MINUTES = 15 * 60 * 1000

function limiter(max: number, message: string, options: { windowMs?: number; skipSuccessfulRequests?: boolean } = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? FIFTEEN_MINUTES,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessfulRequests,
    message: { error: message },
    skip: () => env.isTest,
  })
}

export function createApp() {
  const app = express()

  // Sem isso, atrás de proxy todos os clientes teriam o mesmo IP no rate limit.
  app.set('trust proxy', env.trustProxy)

  app.use(requestContext)

  // A API só devolve JSON: nada de script, frame ou recurso embutido.
  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] },
    },
    hsts: env.isProd ? { maxAge: 63_072_000, includeSubDomains: true, preload: true } : false,
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
  }))

  app.use(cors({
    origin: env.allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
    maxAge: 600,
  }))

  app.use(limiter(600, 'Muitas requisições. Tente novamente em instantes.'))
  app.use(express.json({ limit: env.bodyLimit }))
  app.use(cookieParser())
  app.use(csrfGuard)

  // Verifica também o banco, sem expor detalhes.
  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      res.json({ status: 'ok' })
    } catch {
      res.status(503).json({ status: 'unavailable' })
    }
  })

  // Anti força bruta: só as tentativas que falham contam.
  const credentialLimiter = limiter(10, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.', {
    skipSuccessfulRequests: true,
  })
  const signupLimiter = limiter(5, 'Muitos cadastros a partir desta conexão. Tente mais tarde.', {
    windowMs: 60 * 60 * 1000,
  })
  app.use('/api/auth/login', credentialLimiter)
  app.use('/api/auth/password', credentialLimiter)
  app.use('/api/auth/register', signupLimiter)

  app.use('/api/products', productRoutes)
  app.use('/api', storeRoutes)
  app.use('/api/auth', noStore, authRoutes)
  app.use('/api/orders', noStore, orderRoutes)
  app.use('/api/addresses', noStore, addressRoutes)
  app.use('/api/admin', noStore, adminRoutes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
