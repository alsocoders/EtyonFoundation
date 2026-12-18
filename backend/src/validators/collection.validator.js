import { z } from 'zod'

export const collectEmiSchema = z.object({
  loanCode: z.string({ required_error: 'Loan code is required' }),
  installmentNumber: z.coerce.number().min(1, 'Installment number must be at least 1'),
  dueAmount: z.coerce.number().nonnegative('Due amount must be non-negative'),
  amountReceived: z.coerce.number().positive('Amount received must be greater than zero'),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK', 'CHEQUE']).default('CASH'),
  utrNumber: z.string().optional(),
  remarks: z.string().optional(),
  collectionId: z.string().optional(),
  receiptNumber: z.string().optional(),
})
