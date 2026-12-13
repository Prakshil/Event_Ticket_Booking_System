import type { ReactNode } from 'react'

type Tone = 'neutral' | 'accent' | 'success' | 'danger' | 'warning'

const TONES: Record<Tone, string> = {
  neutral: 'bg-stone-100 text-stone-700 ring-stone-200',
  accent: 'bg-teal-50 text-teal-800 ring-teal-600/20',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  danger: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/25',
}

interface BadgeProps {
  tone?: Tone
  children: ReactNode
}

/** Small status pill: category, seats left, confirmed/cancelled. */
export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
