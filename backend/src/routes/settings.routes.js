import { getSettings, updateSettings } from '../controllers/settings.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'

export async function settingsRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getSettings)
  fastify.patch(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN),
      ],
    },
    updateSettings
  )
}
