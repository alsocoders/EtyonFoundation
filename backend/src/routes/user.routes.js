import {
  getAllUsers,
  getUserById,
  createUser,
  updateUserStatus,
  updateUser,
  deleteUser,
} from '../controllers/user.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { createUserSchema, updateUserStatusSchema } from '../validators/user.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function userRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getAllUsers)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getUserById)

  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
        validateBody(createUserSchema),
      ],
    },
    createUser
  )

  fastify.patch(
    '/:id/status',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
        validateBody(updateUserStatusSchema),
      ],
    },
    updateUserStatus
  )

  fastify.put(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateUser
  )

  fastify.delete(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
      ],
    },
    deleteUser
  )
}

