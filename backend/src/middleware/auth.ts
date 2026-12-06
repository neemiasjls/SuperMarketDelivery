import { Request, Response, NextFunction, CookieOptions } from 'express'
import jwt from 'jsonwebtoken'
import type { Role } from '@prisma/client'
import { env } from '../config/env'
import { prisma } from '../data/prisma'
import { HttpError } from '../lib/http'

export interface SessionUser {
  userId: string
  email: string
  role: Role
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser
      requestId?: string
    }
  }
}

const SESSION_DAYS = 7
const ISSUER = 'vila-aurora'

// O prefixo __Host- faz o navegador exigir HTTPS, Path=/ e nenhum Domain.
export const SESSION_COOKIE = env.cookieSecure ? '__Host-va_session' : 'va_session'

const cookieOptions: CookieOptions = {
  httpOnly: true, // o JavaScript da página não enxerga o token
  secure: env.cookieSecure,
  sameSite: 'lax',
  path: '/',
}

export function startSession(res: Response, user: { id: string; tokenVersion: number }): void {
  const token = jwt.sign({ v: user.tokenVersion }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    issuer: ISSUER,
    expiresIn: `${SESSION_DAYS}d`,
  })
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 })
}

export function endSession(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions)
}

// Lê o cookie e confere no banco se a sessão ainda vale (usuário existe e a
// versão do token não foi revogada). Devolve null quando não há sessão válida.
export async function readSession(req: Request): Promise<SessionUser | null> {
  const token = req.cookies?.[SESSION_COOKIE]
  if (typeof token !== 'string' || !token) return null

  let payload: jwt.JwtPayload
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'], issuer: ISSUER }) as jwt.JwtPayload
  } catch {
    return null
  }
  if (!payload.sub) return null

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, tokenVersion: true },
  })
  if (!user || user.tokenVersion !== payload.v) return null
  return { userId: user.id, email: user.email, role: user.role }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await readSession(req)
  if (!session) {
    endSession(res)
    throw new HttpError(401, 'Sua sessão expirou. Entre novamente.')
  }
  req.user = session
  next()
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await readSession(req)
  if (!session) {
    endSession(res)
    throw new HttpError(401, 'Sua sessão expirou. Entre novamente.')
  }
  // Mesma resposta de rota inexistente: não revela que o painel existe.
  if (session.role !== 'admin') throw new HttpError(404, 'Rota não encontrada')
  req.user = session
  next()
}
