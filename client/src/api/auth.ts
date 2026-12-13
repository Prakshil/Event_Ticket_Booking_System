import type { AuthSession } from '../types'
import { apiRequest } from './client'

export interface RegisterInput {
  name: string
  email: string
  password: string
}

/** `POST /auth/login` answers 401 "Invalid email or password" for both bad cases. */
export function login(email: string, password: string): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function register(input: RegisterInput): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/register', { method: 'POST', body: input })
}
