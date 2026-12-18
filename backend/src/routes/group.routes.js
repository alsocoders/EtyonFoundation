import {
  getAllGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
} from '../controllers/group.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { createGroupSchema } from '../validators/user.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function groupRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getAllGroups)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getGroupById)

  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
        validateBody(createGroupSchema),
      ],
    },
    createGroup
  )

  fastify.put(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateGroup
  )

  fastify.patch(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateGroup
  )

  fastify.delete(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    deleteGroup
  )
}

