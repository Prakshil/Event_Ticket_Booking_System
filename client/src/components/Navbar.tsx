import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { Button } from './ui/Button'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-xl px-3.5 py-2 text-sm font-medium transition',
    isActive
      ? 'bg-stone-900 text-white shadow-xs'
      : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900',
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

  const initial = user?.name.trim().charAt(0).toUpperCase() || 'U'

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
    <header className="sticky top-0 z-10 border-b border-stone-200/85 bg-[#FAF9F6]/90 backdrop-blur-md">
      <nav aria-label="Main" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to={user === null ? '/login' : '/events'} className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-stone-900 text-white shadow-xs">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 text-teal-400"
              >
                <path d="M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9Z" />
                <path d="M13 7v2m0 6v2m0-5v0" />
              </svg>
            </span>
            <div className="leading-tight">
              <span className="font-display block text-base font-semibold tracking-tight text-stone-900">
                Event Tickets
              </span>
              <span className="hidden text-[11px] font-medium text-stone-500 sm:block">
                Box Office
              </span>
            </div>
          </Link>

          {user === null ? (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-200/60 hover:text-stone-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-stone-900 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800"
              >
                Create account
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-1.5 md:flex">{links}</div>

              <div className="hidden items-center gap-3 md:flex">
                <div className="flex items-center gap-2.5 rounded-full border border-stone-200 bg-white py-1 pl-1.5 pr-3 shadow-2xs">
                  <span
                    aria-hidden="true"
                    className="grid size-7 place-items-center rounded-full bg-teal-700 text-xs font-semibold text-white"
                  >
                    {initial}
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-stone-900">{user.name}</p>
                    <p className="text-[11px] text-stone-500">
                      {isAdmin ? 'Administrator' : 'Attendee'}
                    </p>
                  </div>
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
                className="rounded-xl border border-stone-300 bg-white p-2 text-stone-700 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 md:hidden"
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
          <div
            id="mobile-menu"
            className="flex flex-col gap-1.5 border-t border-stone-200 py-3 md:hidden"
          >
            {links}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone-200 pt-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-8 place-items-center rounded-full bg-teal-700 text-xs font-semibold text-white"
                >
                  {initial}
                </span>
                <div>
                  <p className="text-sm font-medium text-stone-900">{user.name}</p>
                  <p className="text-xs text-stone-500">
                    {isAdmin ? 'Administrator' : 'Attendee'}
                  </p>
                </div>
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
