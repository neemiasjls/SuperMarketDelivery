import { Request, Response, NextFunction } from 'express'
import { randomUUID } from 'crypto'
import { env } from '../config/env'
import { HttpError } from '../lib/http'
import { logger } from '../lib/logger'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Proteção contra CSRF. A sessão vive em cookie, então toda requisição que altera
// dados precisa (1) vir de uma origem autorizada e (2) trazer um cabeçalho que
// formulários de outros sites não conseguem enviar.
export function csrfGuard(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next()

  const origin = req.headers.origin
  if (origin && !env.allowedOrigins.includes(origin.replace(/\/$/, ''))) {
    throw new HttpError(403, 'Origem não autorizada')
  }
  if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    throw new HttpError(403, 'Requisição não autorizada')
  }
  if (req.headers['content-length'] && req.headers['content-length'] !== '0' && !req.is('application/json')) {
    throw new HttpError(415, 'Envie os dados em JSON')
  }
  next()
}

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  req.requestId = randomUUID()
  res.setHeader('X-Request-Id', req.requestId)
  const started = Date.now()
  res.on('finish', () => {
    // Só método, caminho (sem query) e status: nada de corpo, cookie ou e-mail.
    logger.info('request', {
      id: req.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms: Date.now() - started,
    })
  })
  next()
}

// Respostas com dados de conta ou pedido nunca ficam em cache de navegador ou proxy.
export function noStore(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store')
  next()
}
