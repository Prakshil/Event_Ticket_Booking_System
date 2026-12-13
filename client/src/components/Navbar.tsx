import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { Button } from './ui/Button'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  ].join(' ')

/**
 * Signed-out visitors still need the sign-in links, so the navbar renders in both states.
 * Admin navigation is hidden unless the cached role says admin; the server enforces it
 * regardless — hiding is convenience, not security.
 */
export function Navbar() {
  const { user, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  function handleSignOut() {
    signOut()
    setMenuOpen(false)
    navigate('/login', { replace: true })
  }

  const links = (
    <>
      <NavLink to="/events" className={linkClass} onClick={() => setMenuOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setMenuOpen(false)}>
        My bookings
      </NavLink>
      {isAdmin ? (
        <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
          Manage events
        </NavLink>
      ) : null}
    </>
  )

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to={user === null ? '/login' : '/events'} className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              ET
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              Event Tickets
            </span>
          </Link>

          {user === null ? (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Create account
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-1 md:flex">{links}</div>

              <div className="hidden items-center gap-3 md:flex">
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">{user.name}</p>
                  <p className="text-xs text-slate-500">
                    {isAdmin ? 'Administrator' : 'Attendee'}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </div>

              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen((current) => !current)}
                className="rounded-lg border border-slate-300 p-2 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 md:hidden"
              >
                <span className="sr-only">Toggle navigation</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="size-5"
                >
                  {menuOpen ? (
                    <path d="M6 6l12 12M18 6L6 18" />
                  ) : (
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  )}
                </svg>
              </button>
            </>
          )}
        </div>

        {user !== null && menuOpen ? (
          <div id="mobile-menu" className="flex flex-col gap-1 border-t border-slate-200 py-3 md:hidden">
            {links}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                <p className="text-xs text-slate-500">
                  {isAdmin ? 'Administrator' : 'Attendee'}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleSignOut}>
                Sign out
              </Button>
            </div>
          </div>
        ) : null}
      </nav>
    </header>
  )
}
