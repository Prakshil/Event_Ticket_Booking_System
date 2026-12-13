import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/AppError'

/** express.json() turns malformed JSON into a SyntaxError flagged with this type. */
function isMalformedJson(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status?: unknown }).status === 400 &&
    'type' in error &&
    (error as { type?: unknown }).type === 'entity.parse.failed'
  )
}

/**
 * The single exit point for failures, so every error response is `{ message }` with a
 * status the client can trust. Unexpected errors are logged and reported generically:
 * internal details never reach the client.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message })
    return
  }

  if (error instanceof ZodError) {
    // Zod can report several issues; the contract requires exactly one message.
    const issue = error.issues[0]
    const field = issue?.path.join('.') ?? 'request'
    res.status(400).json({ message: `${field}: ${issue?.message ?? 'Invalid value'}` })
    return
  }

  if (isMalformedJson(error)) {
    res.status(400).json({ message: 'Request body must be valid JSON' })
    return
  }

  console.error('Unhandled error:', error)
  res.status(500).json({ message: 'Something went wrong on our side' })
}
