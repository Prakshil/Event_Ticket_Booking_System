/** Mongo's duplicate-key error code, i.e. a unique index rejected a write. */
const DUPLICATE_KEY_CODE = 11000

/**
 * A unique index is the only race-free uniqueness check, but it fails with a driver
 * error. This lets services turn that error into the documented 409 instead of a 500.
 */
export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === DUPLICATE_KEY_CODE
  )
}
