import { z } from 'zod'

export const loginSchema = z.object({
  identifier: z
    .string({ required_error: 'Email or Employee ID is required' })
    .trim()
    .min(1, 'Identifier cannot be empty'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password cannot be empty'),
})

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: 'Current password is required' })
    .min(1, 'Current password cannot be empty'),
  newPassword: z
    .string({ required_error: 'New password is required' })
    .min(6, 'New password must be at least 6 characters long'),
})
