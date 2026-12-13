import { z } from 'zod'

/**
 * Emails are normalised here so every layer below (lookups, storage, comparison)
 * sees exactly one spelling of the same address.
 */
const email = z
  .email('Enter a valid email address')
  .transform((value) => value.trim().toLowerCase())

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
