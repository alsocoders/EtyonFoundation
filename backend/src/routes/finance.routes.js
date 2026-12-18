import {
  getCashTrackings,
  createCashTracking,
  verifyCashTracking,
  getBankDeposits,
  createBankDeposit,
  getReconciliations,
  generateReconciliation,
  resolveReconciliation,
} from '../controllers/finance.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import {
  verifyCashTrackingSchema,
  createBankDepositSchema,
  resolveReconciliationSchema,
} from '../validators/finance.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function financeRoutes(fastify, options) {
  // Cash Trackings
  fastify.get('/cash-trackings', { preHandler: [authenticateToken] }, getCashTrackings)

  fastify.post(
    '/cash-trackings',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.FIELD_OFFICER, USER_ROLES.ACCOUNTANT),
      ],
    },
    createCashTracking
  )

  fastify.patch(
    '/cash-trackings/:id/verify',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.ACCOUNTANT),
        validateBody(verifyCashTrackingSchema),
      ],
    },
    verifyCashTracking
  )

  // Bank Deposits
  fastify.get(
    '/bank-deposits',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.ACCOUNTANT),
      ],
    },
    getBankDeposits
  )

  fastify.post(
    '/bank-deposits',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
        validateBody(createBankDepositSchema),
      ],
    },
    createBankDeposit
  )

  // Reconciliations
  fastify.get(
    '/reconciliations',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.ACCOUNTANT),
      ],
    },
    getReconciliations
  )

  fastify.post(
    '/reconciliations/generate',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
      ],
    },
    generateReconciliation
  )

  fastify.patch(
    '/reconciliations/:id/resolve',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
        validateBody(resolveReconciliationSchema),
      ],
    },
    resolveReconciliation
  )
}
