/**
 * An error the API is allowed to show the client. Anything else is a bug and must
 * surface as a generic 500, so internal details never leak through a response.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
  }
}
