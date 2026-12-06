import { testDatabaseUrl } from './test-db'

process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = testDatabaseUrl()
process.env.JWT_SECRET = 'segredo-somente-para-testes-automatizados-0123456789'
process.env.FRONTEND_URL = 'http://localhost:5175'
process.env.PIX_SIMULATION = 'true'
process.env.COOKIE_SECURE = 'false'
