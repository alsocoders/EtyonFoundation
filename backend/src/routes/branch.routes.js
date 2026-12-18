import {
  getAllBranches,
  getBranchById,
  createBranch,
  updateBranch,
  updateBranchStatus,
} from '../controllers/branch.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import {
  createBranchSchema,
  updateBranchSchema,
  updateBranchStatusSchema,
} from '../validators/branch.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function branchRoutes(fastify, options) {
  // All authenticated users can view branches
  fastify.get('/', { preHandler: [authenticateToken] }, getAllBranches)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getBranchById)

  // Only SUPER_ADMIN can create, update, or toggle status of branches
  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
        validateBody(createBranchSchema),
      ],
    },
    createBranch
  )

  fastify.put(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
        validateBody(updateBranchSchema),
      ],
    },
    updateBranch
  )

  fastify.patch(
    '/:id/status',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
        validateBody(updateBranchStatusSchema),
      ],
    },
    updateBranchStatus
  )
}
