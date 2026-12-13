import { categoryLabel, formatDateParts, formatDateTime, formatINR, pluralise } from '../lib/format'
import type { Booking } from '../types'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { cardClass } from './ui/styles'

interface BookingRowProps {
  booking: Booking
  onCancel: (booking: Booking) => void
}

/**
 * Two-part horizontal ticket pass. `canCancel` comes from the server, which checks the
 * event's *current* start time, so the button never disagrees with what cancelling will do.
 */
export function BookingRow({ booking, onCancel }: BookingRowProps) {
  const cancelled = booking.status === 'cancelled'
  const date = formatDateParts(booking.event.dateTime)

  return (
    <li
      className={`${cardClass} grid overflow-hidden md:grid-cols-[1fr_14rem] ${
        cancelled ? 'bg-stone-50/70 opacity-85' : ''
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={cancelled ? 'neutral' : 'success'}>
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </Badge>
          <Badge tone="accent">{categoryLabel(booking.event.category)}</Badge>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium text-stone-600">
            {booking.event.eventCode}
          </span>
        </div>

        <h2 className="font-display mt-3 text-xl font-semibold tracking-tight text-stone-900">
          {booking.event.name}
        </h2>

        <p className="mt-1.5 text-sm text-stone-600">
          {booking.event.venue} · {date.weekday}, {date.day}{' '}
          {date.month.charAt(0) + date.month.slice(1).toLowerCase()} · {date.time}
        </p>

        <p className="mt-3 text-xs text-stone-500">
          Booked {formatDateTime(booking.bookedAt)}
          {booking.cancelledAt === undefined
            ? null
            : ` · Cancelled ${formatDateTime(booking.cancelledAt)}`}
        </p>

        <p className="mt-2 text-xs text-stone-500">
          {cancelled
            ? 'The seats from this booking are back on sale.'
            : booking.canCancel
              ? 'Free cancellation until the event starts.'
              : 'Cancellation closed because the event has started.'}
        </p>
      </div>

      {/* Ticket stub side */}
      <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-stone-200 bg-stone-50/70 p-5 md:flex-col md:items-end md:justify-between md:border-l md:border-t-0">
        <div className="md:text-right">
          <p className="text-xs text-stone-500">
            {booking.tickets} {pluralise(booking.tickets, 'ticket')} ×{' '}
            {formatINR(booking.unitPrice)}
          </p>
          <p className="font-display mt-0.5 text-2xl font-bold tabular-nums text-stone-900">
            {formatINR(booking.totalPrice)}
          </p>
        </div>

        {booking.canCancel ? (
          <Button variant="secondary" size="sm" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
            {cancelled ? 'Voided' : 'Locked'}
          </span>
        )}
      </div>
    </li>
  )
}
