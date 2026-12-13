import { createContext, useContext } from 'react'
import type { RegisterInput } from '../api/auth'
import type { User } from '../types'

export interface AuthContextValue {
  user: User | null
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: RegisterInput) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Failing loudly here beats rendering a half-broken screen: it means a route was mounted
 * outside `AuthProvider`, which is a wiring mistake, not a user-facing condition.
 */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
