import {
  getAllCentres,
  getCentreById,
  createCentre,
  updateCentre,
  deleteCentre,
} from '../controllers/centre.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { createCentreSchema } from '../validators/user.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function centreRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getAllCentres)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getCentreById)

  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
        validateBody(createCentreSchema),
      ],
    },
    createCentre
  )

  fastify.put(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateCentre
  )

  fastify.patch(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateCentre
  )

  fastify.delete(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    deleteCentre
  )
}

