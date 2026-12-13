import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'

const BEARER_PREFIX = 'Bearer '
const NEEDS_LOGIN = 'You need to log in to continue'

function isRole(value: unknown): value is 'user' | 'admin' {
  return value === 'user' || value === 'admin'
}

/**
 * Verifies the Bearer token and attaches the identity. Every failure mode (missing,
 * malformed, expired, wrong signature) answers 401 with the same message: the client
 * cannot act differently on any of them, and the wording hides nothing useful.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  const token = header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() : ''

  if (token === '') {
    res.status(401).json({ message: NEEDS_LOGIN })
    return
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)

    if (typeof payload === 'string' || typeof payload.sub !== 'string' || !isRole(payload.role)) {
      throw new Error('Token payload is missing sub or role')
    }

    req.user = { id: payload.sub, role: payload.role }
    next()
  } catch {
    res.status(401).json({ message: NEEDS_LOGIN })
  }
}
