import { cardClass } from './styles'

/** Placeholder shapes for loading states — better than a blank page or a jumping layout. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-slate-200 ${className}`} />
}

export function EventCardSkeleton() {
  return (
    <li className={`${cardClass} space-y-3 p-5`}>
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-10 w-full" />
    </li>
  )
}
