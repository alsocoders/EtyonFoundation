import { z } from 'zod'

export const addressShape = {
  stateId: z.string().trim().min(1, 'State is required'),
  districtId: z.string().trim().min(1, 'District is required'),
  blockId: z.string().trim().min(1, 'Block is required'),
  stateName: z.string().optional(),
  districtName: z.string().optional(),
  blockName: z.string().optional(),
  addressLine1: z.string().trim().min(3, 'Address line 1 must have at least 3 characters'),
  addressLine2: z.string().optional().or(z.literal('')),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  address: z.string().optional(),
}
