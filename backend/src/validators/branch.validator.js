import { z } from 'zod'
import { addressShape } from './address.validator.js'

export const createBranchSchema = z.object({
  name: z.string().trim().min(2, 'Branch name is required'),
  district: z.string().optional(),
  state: z.string().optional(),
  ...addressShape,
  contactNumber: z.string().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  managerName: z.string().optional(),
  managerPhone: z.string().optional(),
  managerEmail: z.string().email('Invalid manager email').optional().or(z.literal('')),
  managerPassword: z.string().min(6, 'Manager password must be at least 6 characters').optional().or(z.literal('')),
  openedDate: z.string().optional(),
  branchId: z.string().optional(),
})

export const updateBranchSchema = createBranchSchema.partial()

export const updateBranchStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], { required_error: 'Status must be ACTIVE or INACTIVE' }),
})
