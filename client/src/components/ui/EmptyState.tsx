import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
}

/** An empty list is a normal outcome, not an error — say what to do next. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/75 px-6 py-16 text-center">
      <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full border border-stone-200 bg-stone-50 text-stone-500">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9Z" />
          <path d="M9 12h6" />
        </svg>
      </div>
      <h2 className="text-base font-semibold text-stone-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">{description}</p>
      {action === undefined ? null : <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
