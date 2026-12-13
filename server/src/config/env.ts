import { config } from 'dotenv'
import { z } from 'zod'

config({ quiet: true })

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default('24h'),
  ADMIN_NAME: z.string().min(1).default('Admin'),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(1),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const issue = parsed.error.issues[0]
  const field = issue?.path.join('.') ?? 'env'
  throw new Error(`Invalid environment: ${field}: ${issue?.message ?? 'unknown problem'}`)
}

/**
 * Validated once at import time. A missing or malformed variable fails at boot
 * instead of throwing halfway through a request.
 */
export const env = parsed.data
