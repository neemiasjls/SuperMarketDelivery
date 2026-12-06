import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { HttpError } from '../lib/http'
import { logger } from '../lib/logger'

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Rota não encontrada' })
}

// Nunca devolve stack, SQL ou mensagem interna: o detalhe fica só no log do servidor.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, ...err.details })
    return
  }

  const bodyError = err as { type?: string; status?: number }
  if (bodyError?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Requisição grande demais' })
    return
  }
  if (bodyError?.type === 'entity.parse.failed' || bodyError?.type === 'charset.unsupported') {
    res.status(400).json({ error: 'JSON inválido' })
    return
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    res.status(404).json({ error: 'Registro não encontrado' })
    return
  }

  logger.error('erro não tratado', {
    id: req.requestId,
    method: req.method,
    path: req.path,
    name: err instanceof Error ? err.name : 'unknown',
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  })
  res.status(500).json({ error: 'Erro interno do servidor', requestId: req.requestId })
}
