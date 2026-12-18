import {
  getAllCollections,
  getTodaysDue,
  collectEMI,
} from '../controllers/collection.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { collectEmiSchema } from '../validators/collection.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function collectionRoutes(fastify, options) {
  fastify.get('/today-due', { preHandler: [authenticateToken] }, getTodaysDue)
  fastify.get('/', { preHandler: [authenticateToken] }, getAllCollections)

  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(
          USER_ROLES.SUPER_ADMIN,
          USER_ROLES.BRANCH_MANAGER,
          USER_ROLES.FIELD_OFFICER,
          USER_ROLES.ACCOUNTANT
        ),
        validateBody(collectEmiSchema),
      ],
    },
    collectEMI
  )
}
