/**
 * Input styling lives in one constant so every form control looks identical and gets the
 * same visible focus ring (a baseline accessibility requirement, not decoration).
 */
export const inputClass =
  'w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 shadow-xs transition placeholder:text-stone-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500'

export const selectClass = `${inputClass} pr-8`

export const cardClass =
  'rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04),0_8px_24px_-14px_rgba(28,25,23,0.08)]'

export const pageClass = 'mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8'
