import { z } from 'zod'
import { addressShape } from './address.validator.js'

export const createCentreSchema = z.object({
  name: z.string().trim().min(2, 'Centre name is required'),
  branchId: z.string({ required_error: 'Branch ID is required' }),
  branchName: z.string().optional(),
  collectionDay: z
    .enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
    .default('Monday'),
  collectionFrequency: z.enum(['WEEKLY', 'HALF_MONTHLY', 'MONTHLY']).default('WEEKLY'),
  fieldOfficerId: z.string({ required_error: 'Field Officer ID is required' }),
  fieldOfficerName: z.string().optional(),
  remarks: z.string().optional(),
  centreId: z.string().optional(),
  ...addressShape,
})

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name is required'),
  centreId: z.string({ required_error: 'Centre ID is required' }),
  centreName: z.string().optional(),
  branchId: z.string({ required_error: 'Branch ID is required' }),
  branchName: z.string().optional(),
  groupLeaderName: z.string().optional(),
  fieldOfficerId: z.string().optional(),
  fieldOfficerName: z.string().optional(),
  formationDate: z.string().optional(),
  groupId: z.string().optional(),
})

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().email('Invalid email address'),
  mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters').default('password123'),
  role: z.enum(['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FIELD_OFFICER'], {
    required_error: 'Role must be one of SUPER_ADMIN, BRANCH_MANAGER, ACCOUNTANT, FIELD_OFFICER',
  }),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  avatarUrl: z.string().optional(),
  employeeId: z.string().optional(),
})

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], { required_error: 'Status must be ACTIVE or INACTIVE' }),
})
