import { getDashboardSummary } from '../controllers/dashboard.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'

export async function dashboardRoutes(fastify, options) {
  fastify.get('/summary', { preHandler: [authenticateToken] }, getDashboardSummary)
}

export default dashboardRoutes
