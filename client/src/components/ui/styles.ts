/**
 * Input styling lives in one constant so every form control looks identical and gets the
 * same visible focus ring (a baseline accessibility requirement, not decoration).
 */
export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'

export const selectClass = `${inputClass} pr-8`

export const cardClass = 'rounded-2xl border border-slate-200 bg-white shadow-sm'

export const pageClass = 'mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8'
