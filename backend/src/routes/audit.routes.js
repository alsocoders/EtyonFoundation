import { getAuditLogs, createAuditLog } from '../controllers/settings.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'

export async function auditRoutes(fastify, options) {
  fastify.get(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    getAuditLogs
  )
  fastify.post('/', { preHandler: [authenticateToken] }, createAuditLog)
}
