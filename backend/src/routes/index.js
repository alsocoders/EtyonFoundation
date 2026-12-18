import { authRoutes } from './auth.routes.js'
import { userRoutes } from './user.routes.js'
import { branchRoutes } from './branch.routes.js'
import { centreRoutes } from './centre.routes.js'
import { groupRoutes } from './group.routes.js'
import { customerRoutes } from './customer.routes.js'
import { loanRoutes } from './loan.routes.js'
import { collectionRoutes } from './collection.routes.js'
import { receiptRoutes } from './receipt.routes.js'
import { financeRoutes } from './finance.routes.js'
import { statsRoutes } from './stats.routes.js'
import { settingsRoutes } from './settings.routes.js'
import { auditRoutes } from './audit.routes.js'
import { uploadRoutes } from './upload.routes.js'
import { dashboardRoutes } from './dashboard.routes.js'
import { productRoutes } from './product.routes.js'
import { locationRoutes } from './location.routes.js'
import { paymentRoutes } from './payment.routes.js'
import { reportsRoutes } from './reports.routes.js'

export async function masterRoutes(fastify, options) {
  // Health check endpoint
  fastify.get('/health', async () => {
    return {
      status: 'ok',
      service: 'Etyon Foundation Loan & Microfinance Management API',
      timestamp: new Date().toISOString(),
      architecture: 'Enterprise Modular MVC',
      database: 'MongoDB connected',
    }
  })

  // Modular domain route groups
  await fastify.register(authRoutes, { prefix: '/auth' })
  await fastify.register(dashboardRoutes, { prefix: '/dashboard' })
  await fastify.register(productRoutes, { prefix: '/products' })
  await fastify.register(locationRoutes, { prefix: '/locations' })
  await fastify.register(userRoutes, { prefix: '/users' })
  await fastify.register(branchRoutes, { prefix: '/branches' })
  await fastify.register(centreRoutes, { prefix: '/centres' })
  await fastify.register(groupRoutes, { prefix: '/groups' })
  await fastify.register(customerRoutes, { prefix: '/customers' })
  await fastify.register(loanRoutes, { prefix: '/loans' })
  await fastify.register(collectionRoutes, { prefix: '/collections' })
  await fastify.register(receiptRoutes, { prefix: '/receipts' })
  await fastify.register(financeRoutes) // mounts /cash-trackings, /bank-deposits, /reconciliations
  await fastify.register(statsRoutes, { prefix: '/stats' })
  await fastify.register(reportsRoutes, { prefix: '/reports' })
  await fastify.register(settingsRoutes, { prefix: '/settings' })
  await fastify.register(paymentRoutes, { prefix: '/payments' })
  await fastify.register(auditRoutes, { prefix: '/audit-logs' })
  await fastify.register(uploadRoutes, { prefix: '/upload' })
}

export default masterRoutes
