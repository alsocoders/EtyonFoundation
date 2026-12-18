import {
  getApplications,
  applyLoan,
  foVerify,
  bmApprove,
  bmReject,
  accountantVerify,
  disburseLoan,
  getActiveLoans,
  getLoanById,
  getDisbursements,
  assignFieldOfficer,
} from '../controllers/loan.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import {
  applyLoanSchema,
  disburseLoanSchema,
  remarksOnlySchema,
  assignFieldOfficerSchema,
} from '../validators/loan.validator.js'
import { USER_ROLES } from '../constants/roles.js'

export async function loanRoutes(fastify, options) {
  fastify.get('/applications', { preHandler: [authenticateToken] }, getApplications)

  // Submit loan application: FO, BM, or Super Admin
  fastify.post(
    '/applications',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER, USER_ROLES.FIELD_OFFICER),
        validateBody(applyLoanSchema),
      ],
    },
    applyLoan
  )

  // Field Officer field verification
  fastify.patch(
    '/applications/:id/fo-verify',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.FIELD_OFFICER),
        validateBody(remarksOnlySchema),
      ],
    },
    foVerify
  )

  // Branch Manager approval
  fastify.patch(
    '/applications/:id/bm-approve',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
        validateBody(remarksOnlySchema),
      ],
    },
    bmApprove
  )

  // Branch Manager rejection
  fastify.patch(
    '/applications/:id/bm-reject',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
        validateBody(remarksOnlySchema),
      ],
    },
    bmReject
  )

  // Accountant bank details verification
  fastify.patch(
    '/applications/:id/accountant-verify',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
        validateBody(remarksOnlySchema),
      ],
    },
    accountantVerify
  )

  // Loan disbursement: Accountant or Super Admin only
  fastify.post(
    '/disburse',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.ACCOUNTANT),
        validateBody(disburseLoanSchema),
      ],
    },
    disburseLoan
  )

  fastify.get('/active', { preHandler: [authenticateToken] }, getActiveLoans)
  fastify.get('/active/:id', { preHandler: [authenticateToken] }, getLoanById)
  fastify.patch(
    '/:id/assign-fo',
    {
      preHandler: [
        authenticateToken,
        requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
        validateBody(assignFieldOfficerSchema),
      ],
    },
    assignFieldOfficer
  )
  fastify.get('/disbursements', { preHandler: [authenticateToken] }, getDisbursements)
}

