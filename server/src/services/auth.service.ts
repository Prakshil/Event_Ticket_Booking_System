import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { toPublicUser, User, type PublicUser, type Role } from '../models/User'
import { AppError } from '../utils/AppError'
import type { LoginInput, RegisterInput } from '../validators/auth.validator'

const BCRYPT_COST = 10
const DUPLICATE_KEY_CODE = 11000

/** Identical for "unknown email" and "wrong password" so accounts cannot be probed. */
const INVALID_CREDENTIALS = 'Invalid email or password'

export interface AuthResult {
  token: string
  user: PublicUser
}

const expiresIn = env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn']

function issueToken(user: { id: string; role: Role }): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn })
}

function duplicateEmailMessage(email: string): string {
  return `An account with ${email} already exists`
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === DUPLICATE_KEY_CODE
  )
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  // Pre-check only to produce a clear message; the unique index below is the real guarantee.
  if (await User.exists({ email: input.email })) {
    throw new AppError(409, duplicateEmailMessage(input.email))
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST)

  try {
    // role is hard-coded: a "role" key in the body is stripped by the validator, and
    // public registration must never mint an admin.
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user',
    })

    return {
      token: issueToken({ id: user._id.toString(), role: user.role }),
      user: toPublicUser(user),
    }
  } catch (error) {
    // Two simultaneous registrations can both pass the pre-check; the index still rejects one.
    if (isDuplicateKeyError(error)) throw new AppError(409, duplicateEmailMessage(input.email))
    throw error
  }
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash')
  const passwordHash = user?.passwordHash
  const passwordMatches = passwordHash ? await bcrypt.compare(input.password, passwordHash) : false

  if (!user || !passwordMatches) throw new AppError(401, INVALID_CREDENTIALS)

  return {
    token: issueToken({ id: user._id.toString(), role: user.role }),
    user: toPublicUser(user),
  }
}
