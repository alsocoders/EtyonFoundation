import { z } from 'zod'

export const applyLoanSchema = z.object({
  customerId: z.string({ required_error: 'Customer ID is required' }),
  customerName: z.string({ required_error: 'Customer name is required' }),
  requestedAmount: z.coerce.number().positive('Requested amount must be greater than zero'),
  interestRate: z.coerce.number().min(0, 'Interest rate cannot be negative').default(22),
  interestType: z.enum(['FLAT', 'REDUCING']).default('FLAT'),
  tenureMonths: z.coerce.number().positive('Tenure must be positive').default(12),
  frequency: z.enum(['WEEKLY', 'HALF_MONTHLY', 'MONTHLY']).default('WEEKLY'),
  purpose: z.string().trim().min(3, 'Loan purpose is required'),
  loanProduct: z.string().optional(),
  productId: z.string().optional(),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  centreId: z.string().optional(),
  centreName: z.string().optional(),
  groupId: z.string().optional(),
  groupName: z.string().optional(),
  fieldOfficerId: z.string().optional(),
  fieldOfficerName: z.string().optional(),
  applicationNumber: z.string().optional(),
})

export const disburseLoanSchema = z.object({
  appId: z.string({ required_error: 'Application ID is required' }),
  paymentMode: z.string().default('NEFT'),
  utrNumber: z.string().optional(),
  remarks: z.string().optional(),
})

export const remarksOnlySchema = z.object({
  remarks: z.string().optional(),
})

export const assignFieldOfficerSchema = z.object({
  fieldOfficerId: z.string().trim().min(1, 'Field officer is required'),
})
