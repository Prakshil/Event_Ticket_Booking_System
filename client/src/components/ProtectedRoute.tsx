import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

interface ProtectedRouteProps {
  /** Admin-only areas render a clear refusal instead of a redirect loop. */
  adminOnly?: boolean
}

/**
 * Route-level guard, so no page has to re-check the session. `state.from` lets the login
 * screen return the user to the page they actually asked for.
 */
export function ProtectedRoute({ adminOnly = false }: ProtectedRouteProps) {
  const { user } = useAuth()
  const location = useLocation()

  if (user === null) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-stone-900">Administrators only</h1>
        <p className="mt-2 text-sm text-stone-600">
          This area manages events. Your account does not have permission to open it.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800"
        >
          Back to events
        </Link>
      </div>
    )
  }

  return <Outlet />
}
