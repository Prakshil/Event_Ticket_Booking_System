import type { ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

/**
 * Split-panel shell for sign in and sign up: a quiet editorial box-office panel paired with
 * the form on desktop, collapsing cleanly to a single card on mobile.
 */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-16">
      <section className="relative hidden overflow-hidden rounded-3xl bg-stone-950 p-10 text-stone-100 shadow-xl lg:flex lg:min-h-[32rem] lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#a8a29e 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-stone-800 bg-stone-900/90 px-3 py-1 text-xs font-medium text-teal-300">
            <span className="size-1.5 rounded-full bg-teal-400" />
            Verified seat inventory
          </span>
          <h2 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-white">
            Reserve your seats before the curtain rises.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-stone-300">
            Browse upcoming concerts, conferences, sports fixtures, and stage performances with
            live seat availability and instant INR passes.
          </p>
        </div>

        <dl className="relative grid grid-cols-2 gap-4 border-t border-stone-800 pt-6 text-xs">
          <div>
            <dt className="text-stone-400">Pricing</dt>
            <dd className="mt-1 font-medium text-white">Exact integer INR</dd>
          </div>
          <div>
            <dt className="text-stone-400">Flexibility</dt>
            <dd className="mt-1 font-medium text-white">Cancel until start time</dd>
          </div>
        </dl>
      </section>

      <div className="mx-auto w-full max-w-md">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_12px_32px_-16px_rgba(28,25,23,0.12)] sm:p-8">
          <div className="mb-6 space-y-1.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-stone-900">
              {title}
            </h1>
            <p className="text-sm text-stone-600">{subtitle}</p>
          </div>
          {children}
        </div>
        <p className="mt-5 text-center text-sm text-stone-600">{footer}</p>
      </div>
    </div>
  )
}
