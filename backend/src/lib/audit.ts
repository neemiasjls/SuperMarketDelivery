import { Request } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../data/prisma'
import { logger } from './logger'

// Registra ações sensíveis (login, troca de senha, ações do painel). Falha de
// auditoria não derruba a requisição, mas fica no log.
export async function audit(
  req: Request,
  action: string,
  data: { actorId?: string | null; entity?: string; entityId?: string; meta?: Prisma.InputJsonValue } = {},
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: data.actorId ?? req.user?.userId ?? null,
        action,
        entity: data.entity,
        entityId: data.entityId,
        meta: data.meta,
        ip: req.ip,
      },
    })
  } catch (err) {
    logger.error('falha ao gravar auditoria', { action, message: err instanceof Error ? err.message : String(err) })
  }
}
