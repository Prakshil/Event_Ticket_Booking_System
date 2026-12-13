import { ApiError } from '../api/client'

/**
 * Every screen renders `error.message`, so the only job here is turning an unknown
 * thrown value into the single sentence the API contract promises.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Something went wrong. Please try again.'
}

/** 409 means "the world moved"; 401/403 are handled globally by the API client. */
export function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409
}
