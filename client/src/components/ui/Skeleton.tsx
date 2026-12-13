import { cardClass } from './styles'

/** Placeholder shapes for loading states — better than a blank page or a jumping layout. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-stone-200/80 ${className}`} />
}

export function EventCardSkeleton() {
  return (
    <li className={`${cardClass} space-y-4 p-5`}>
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
      <Skeleton className="h-6 w-3/4" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="border-t border-dashed border-stone-200 pt-4">
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </li>
  )
}
