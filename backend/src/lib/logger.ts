import { env } from '../config/env'

type Level = 'info' | 'warn' | 'error'

// Log estruturado, sem dados pessoais: nunca registrar corpo de requisição, senha ou token.
function write(level: Level, message: string, data?: Record<string, unknown>): void {
  if (env.isTest) return
  const line = env.isProd
    ? JSON.stringify({ time: new Date().toISOString(), level, message, ...data })
    : `[${new Date().toISOString()}] ${level.toUpperCase()} ${message}${data ? ' ' + JSON.stringify(data) : ''}`
  if (level === 'error') console.error(line)
  else console.log(line)
}

export const logger = {
  info: (message: string, data?: Record<string, unknown>) => write('info', message, data),
  warn: (message: string, data?: Record<string, unknown>) => write('warn', message, data),
  error: (message: string, data?: Record<string, unknown>) => write('error', message, data),
}
