import {
  getSuperAdminStats,
  getBranchStats,
  getAccountantStats,
  getFieldOfficerStats,
} from '../controllers/stats.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'

export async function statsRoutes(fastify, options) {
  fastify.get(
    '/super-admin',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
      ],
    },
    getSuperAdminStats
  )

  fastify.get(
    '/branch/:branchId',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    getBranchStats
  )

  fastify.get(
    '/accountant/:branchId',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
      ],
    },
    getAccountantStats
  )

  fastify.get(
    '/field-officer/:foId',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
      ],
    },
    getFieldOfficerStats
  )
}
