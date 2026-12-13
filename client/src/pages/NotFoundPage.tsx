import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-24 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900">
        This page does not exist
      </h1>
      <p className="mt-2 text-sm text-stone-600">
        The link may be old, or the event may have been removed.
      </p>
      <Link
        to="/events"
        className="mt-6 inline-flex rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800"
      >
        Go to events
      </Link>
    </div>
  )
}
