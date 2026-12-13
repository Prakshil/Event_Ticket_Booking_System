import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { login, register, type RegisterInput } from '../api/auth'
import { getToken, setToken, setUnauthorizedHandler } from '../api/client'
import type { AuthSession, User } from '../types'
import { AuthContext, type AuthContextValue } from './auth-context'

const USER_KEY = 'etb.user'

/**
 * The token is persisted in localStorage (documented XSS trade-off in the README) so a
 * page refresh does not sign the user out. The public user object is cached next to it
 * only to render the navbar; it never contains a secret.
 */
function readStoredUser(): User | null {
  if (getToken() === null) return null

  try {
    const raw = window.localStorage.getItem(USER_KEY)
    if (raw === null) return null
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

function storeUser(user: User | null): void {
  try {
    if (user === null) window.localStorage.removeItem(USER_KEY)
    else window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch {
    // Storage blocked: the session still lives in memory for this tab.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser)

  const applySession = useCallback((session: AuthSession | null) => {
    setToken(session?.token ?? null)
    setUser(session?.user ?? null)
    storeUser(session?.user ?? null)
  }, [])

  useEffect(() => {
    // Any 401 on a request that carried a token means it is no longer valid.
    setUnauthorizedHandler(() => applySession(null))
    return () => setUnauthorizedHandler(null)
  }, [applySession])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === 'admin',
      signIn: async (email, password) => {
        applySession(await login(email, password))
      },
      signUp: async (input: RegisterInput) => {
        applySession(await register(input))
      },
      signOut: () => applySession(null),
    }),
    [user, applySession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
