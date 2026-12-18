import { z } from 'zod'
import { addressShape } from './address.validator.js'

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must have at least 2 characters'),
  fatherSpouseName: z.string().optional(),
  dob: z.string().optional(),
  age: z.coerce.number().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('FEMALE'),
  ...addressShape,
  mobileNumber: z
    .string()
    .trim()
    .min(10, 'Mobile number must be at least 10 digits')
    .max(15, 'Mobile number too long'),
  alternateNumber: z.string().optional(),
  aadhaarNumber: z
    .string()
    .trim()
    .min(12, 'Aadhaar number must be 12 digits'),
  panNumber: z.string().optional(),
  voterId: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifsc: z.string().optional(),
  accountHolderName: z.string().optional(),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  centreId: z.string().optional(),
  centreName: z.string().optional(),
  groupId: z.string().optional(),
  groupName: z.string().optional(),
  fieldOfficerId: z.string().optional(),
  fieldOfficerName: z.string().optional(),
  photoUrl: z.string().optional(),
  documents: z.array(z.any()).optional(),
  remarks: z.string().optional(),
  // Support custom/client generated id
  customerId: z.string().optional(),
  referenceTicketNumber: z.string().optional(),
})

export const updateKycSchema = z.object({
  status: z.enum(['PENDING', 'VERIFIED', 'REJECTED'], {
    required_error: 'KYC status must be PENDING, VERIFIED, or REJECTED',
  }),
  remarks: z.string().optional(),
})
