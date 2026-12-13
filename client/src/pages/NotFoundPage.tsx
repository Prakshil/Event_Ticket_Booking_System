import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        This page does not exist
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The link may be old, or the event may have been removed.
      </p>
      <Link
        to="/events"
        className="mt-6 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
      >
        Go to events
      </Link>
    </div>
  )
}
