import { env } from './config/env'
import { createApp } from './app'
import { prisma } from './data/prisma'
import { logger } from './lib/logger'
import { cancelExpiredPixOrders } from './services/orders'

const app = createApp()

const server = app.listen(env.port, () => {
  logger.info(`API no ar na porta ${env.port}`, { ambiente: env.nodeEnv })
})

// Limites contra conexões lentas que seguram o servidor.
server.requestTimeout = 30_000
server.headersTimeout = 15_000

// Pix não pago em 30 minutos: cancela o pedido e devolve o estoque.
const sweeper = setInterval(() => {
  cancelExpiredPixOrders().catch(err => logger.error('falha ao expirar Pix', { message: String(err) }))
}, 60_000)
sweeper.unref()

async function shutdown(signal: string): Promise<void> {
  logger.info(`encerrando (${signal})`)
  clearInterval(sweeper)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('unhandledRejection', reason => {
  logger.error('promessa rejeitada sem tratamento', { message: String(reason) })
})
