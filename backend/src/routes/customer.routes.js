import {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateKycStatus,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customer.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { createCustomerSchema, updateKycSchema } from '../validators/customer.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function customerRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getAllCustomers)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getCustomerById)

  fastify.post(
    '/',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
        validateBody(createCustomerSchema),
      ],
    },
    createCustomer
  )

  fastify.put(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateCustomer
  )

  fastify.patch(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    updateCustomer
  )

  fastify.patch(
    '/:id/kyc',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
        validateBody(updateKycSchema),
      ],
    },
    updateKycStatus
  )

  fastify.delete(
    '/:id',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
      ],
    },
    deleteCustomer
  )
}
