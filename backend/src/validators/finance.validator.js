import { z } from 'zod'

export const verifyCashTrackingSchema = z.object({
  status: z.enum(['VERIFIED', 'MISMATCH', 'PENDING_VERIFICATION']).default('VERIFIED'),
  verifiedBy: z.string().optional(),
  remarks: z.string().optional(),
  cashSubmitted: z.coerce.number().optional(),
})

export const createBankDepositSchema = z.object({
  depositAmount: z.coerce.number().positive('Deposit amount must be positive'),
  bankName: z.string().trim().min(2, 'Bank name is required'),
  slipNumber: z.string().trim().min(1, 'Deposit slip number is required'),
  utrReferenceNumber: z.string().trim().min(1, 'UTR / Reference number is required'),
  depositDate: z.string().optional(),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  accountantId: z.string().optional(),
  accountantName: z.string().optional(),
  relatedCashCollection: z.string().optional(),
  remarks: z.string().optional(),
  depositId: z.string().optional(),
})

export const resolveReconciliationSchema = z.object({
  notes: z.string().trim().min(1, 'Resolution notes are required'),
})
