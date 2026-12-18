import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'
import { getAnalytics } from '../controllers/reports.controller.js'

export async function reportsRoutes(fastify) {
  // FO does not get HQ/branch analytics reports — only SA / BM / Accountant
  fastify.get(
    '/analytics',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.ACCOUNTANT),
      ],
    },
    getAnalytics
  )
}

export default reportsRoutes
