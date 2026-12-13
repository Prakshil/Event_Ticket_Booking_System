/**
 * The single HTTP entry point. Screens never call `fetch` directly, so the token, the
 * error shape and the "session expired" reaction are implemented exactly once.
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'
const TOKEN_KEY = 'etb.token'

/** One error type for every failure, so the UI can always show `error.message`. */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let token: string | null = readStoredToken()
let onUnauthorized: (() => void) | null = null

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    // Storage can be blocked (private mode, hardened browser); the in-memory copy still works.
    return null
  }
}

export function setToken(next: string | null): void {
  token = next
  try {
    if (next === null) window.localStorage.removeItem(TOKEN_KEY)
    else window.localStorage.setItem(TOKEN_KEY, next)
  } catch {
    // Ignored on purpose: the session stays usable for this tab.
  }
}

export function getToken(): string | null {
  return token
}

/**
 * AuthContext registers a handler so an expired token drops the session exactly once.
 * A 401 on a request that carried no token is a wrong password, not an expiry, so only
 * authenticated calls trigger this.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

export type SearchQuery = Record<string, string | undefined>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: SearchQuery
}

/** Values are dropped when blank so "no filter" never becomes `?name=`. */
function buildUrl(path: string, query?: SearchQuery): string {
  if (query === undefined) return `${BASE_URL}${path}`

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value.trim() !== '') params.set(key, value)
  }

  const search = params.toString()
  return search === '' ? `${BASE_URL}${path}` : `${BASE_URL}${path}?${search}`
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload: unknown = await response.json()
    if (payload !== null && typeof payload === 'object' && 'message' in payload) {
      const { message } = payload as { message?: unknown }
      if (typeof message === 'string' && message.trim() !== '') return message
    }
  } catch {
    // Empty or non-JSON body: fall through to a status-based sentence.
  }

  if (response.status === 401) return 'Your session has expired. Please sign in again.'
  return `The server could not complete that request (status ${response.status}).`
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  const sentToken = token

  if (sentToken !== null) headers.Authorization = `Bearer ${sentToken}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0)
  }

  if (response.status === 401 && sentToken !== null) onUnauthorized?.()

  if (!response.ok) throw new ApiError(await readErrorMessage(response), response.status)
  if (response.status === 204) return undefined as T

  return (await response.json()) as T
}
