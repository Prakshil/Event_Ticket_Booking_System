import type { Event } from '../types'
import { categoryLabel, formatDateTime, formatINR, hasStarted, pluralise } from '../lib/format'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { cardClass } from './ui/styles'

interface EventCardProps {
  event: Event
  onBook: (event: Event) => void
}

/**
 * One event, read-only. The Book button is disabled for reasons the server would also
 * refuse (sold out, already started) so the user is not sent into a guaranteed 409.
 */
export function EventCard({ event, onBook }: EventCardProps) {
  const started = hasStarted(event.dateTime)
  const soldOut = event.soldOut || event.seatsAvailable === 0

  const bookLabel = soldOut ? 'Sold out' : started ? 'Booking closed' : 'Book tickets'

  return (
    <li className={`${cardClass} flex flex-col gap-4 p-5 transition hover:shadow-md`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="accent">{categoryLabel(event.category)}</Badge>
          <h3 className="text-base font-semibold leading-snug text-slate-900">{event.name}</h3>
        </div>
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold tracking-wide text-slate-600">
          {event.eventCode}
        </span>
      </div>

      <dl className="space-y-1 text-sm text-slate-600">
        <div className="flex items-start gap-2">
          <dt className="sr-only">Venue</dt>
          <dd>{event.venue}</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">Starts</dt>
          <dd>{formatDateTime(event.dateTime)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">{formatINR(event.price)}</p>
          <p className="text-xs text-slate-500">per ticket</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          {soldOut ? (
            <Badge tone="warning">Sold out</Badge>
          ) : (
            <Badge tone={event.seatsAvailable <= 5 ? 'warning' : 'success'}>
              {event.seatsAvailable} {pluralise(event.seatsAvailable, 'seat')} left
            </Badge>
          )}
          <Button onClick={() => onBook(event)} disabled={soldOut || started}>
            {bookLabel}
          </Button>
        </div>
      </div>
    </li>
  )
}
