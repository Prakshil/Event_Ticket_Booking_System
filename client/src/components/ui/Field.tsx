import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  htmlFor: string
  hint?: string
  /** Server or client message; rendered next to the control it belongs to. */
  error?: string | null
  children: ReactNode
}

/** Label + control + helper text. Every input in the app is wrapped in one of these. */
export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-stone-800">
        {label}
      </label>
      {children}
      {error === null || error === undefined ? (
        hint === undefined ? null : (
          <p className="text-xs text-stone-500">{hint}</p>
        )
      ) : (
        <p className="text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  )
}
