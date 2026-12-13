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
        <h1 className="text-xl font-semibold text-slate-900">Administrators only</h1>
        <p className="mt-2 text-sm text-slate-600">
          This area manages events. Your account does not have permission to open it.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          Back to events
        </Link>
      </div>
    )
  }

  return <Outlet />
}
