import type { ReactNode } from 'react'

type Tone = 'error' | 'success' | 'info'

const TONES: Record<Tone, string> = {
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  success: 'border-teal-200 bg-teal-50 text-teal-900',
  info: 'border-stone-200 bg-stone-100 text-stone-800',
}

interface AlertProps {
  tone?: Tone
  children: ReactNode
}

/**
 * One message component for server errors, confirmations and hints. `role="alert"` makes
 * assistive tech announce failures the moment they appear.
 */
export function Alert({ tone = 'info', children }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${TONES[tone]}`}
    >
      {children}
    </div>
  )
}
