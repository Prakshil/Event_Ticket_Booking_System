import type { Event, EventCategory } from '../types'
import { categoryLabel, formatDateParts, formatINR, hasStarted, pluralise } from '../lib/format'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { cardClass } from './ui/styles'

interface EventCardProps {
  event: Event
  onBook: (event: Event) => void
}

const CATEGORY_ACCENT: Record<EventCategory, string> = {
  concert: 'bg-teal-600',
  conference: 'bg-sky-700',
  sports: 'bg-amber-600',
  theatre: 'bg-rose-600',
}

/**
 * Ticket-pass card. The Book button is disabled for reasons the server would also refuse
 * (sold out, already started) so the user is not sent into a guaranteed 409.
 */
export function EventCard({ event, onBook }: EventCardProps) {
  const started = hasStarted(event.dateTime)
  const soldOut = event.soldOut || event.seatsAvailable === 0
  const date = formatDateParts(event.dateTime)

  const bookLabel = soldOut ? 'Sold out' : started ? 'Booking closed' : 'Book tickets'

  return (
    <li
      className={`${cardClass} group relative flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_32px_-16px_rgba(28,25,23,0.16)]`}
    >
      <div aria-hidden="true" className={`h-1 w-full ${CATEGORY_ACCENT[event.category]}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{categoryLabel(event.category)}</Badge>
              <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide text-stone-600">
                {event.eventCode}
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold leading-snug text-stone-900">
              {event.name}
            </h3>
          </div>

          <div
            aria-hidden="true"
            className="shrink-0 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-center"
          >
            <span className="block text-[10px] font-semibold tracking-wider text-teal-800">
              {date.month}
            </span>
            <span className="font-display block text-lg font-bold leading-none text-stone-900">
              {date.day}
            </span>
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-sm text-stone-600">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Venue</dt>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="mt-0.5 size-4 shrink-0 text-stone-400"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10 17.5s5.5-4.4 5.5-9a5.5 5.5 0 1 0-11 0c0 4.6 5.5 9 5.5 9Z"
              />
              <circle cx="10" cy="8.5" r="1.75" />
            </svg>
            <dd className="line-clamp-1">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Starts</dt>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="size-4 shrink-0 text-stone-400"
            >
              <circle cx="10" cy="10" r="7" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6.5v3.8l2.5 1.5" />
            </svg>
            <dd>
              {date.weekday}, {date.day} {date.month.charAt(0) + date.month.slice(1).toLowerCase()} ·{' '}
              {date.time}
            </dd>
          </div>
        </dl>

        {/* Perforated ticket stub divider with edge notches */}
        <div className="relative mt-5 border-t border-dashed border-stone-200 pt-4">
          <span
            aria-hidden="true"
            className="absolute -left-7 -top-2.5 size-4 rounded-full border border-stone-200 bg-[#FAF9F6]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-7 -top-2.5 size-4 rounded-full border border-stone-200 bg-[#FAF9F6]"
          />

          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                Ticket price
              </p>
              <p className="font-display text-xl font-bold tabular-nums text-stone-900">
                {formatINR(event.price)}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2">
              {soldOut ? (
                <Badge tone="warning">Sold out</Badge>
              ) : (
                <Badge tone={event.seatsAvailable <= 5 ? 'warning' : 'success'}>
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      event.seatsAvailable <= 5 ? 'bg-amber-600' : 'bg-emerald-600'
                    }`}
                  />
                  {event.seatsAvailable} {pluralise(event.seatsAvailable, 'seat')} left
                </Badge>
              )}
              <Button
                variant={soldOut || started ? 'secondary' : 'primary'}
                onClick={() => onBook(event)}
                disabled={soldOut || started}
              >
                {bookLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}
