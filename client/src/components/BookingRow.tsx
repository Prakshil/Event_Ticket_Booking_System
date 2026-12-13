import { formatDateTime, formatINR, pluralise } from '../lib/format'
import type { Booking } from '../types'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { cardClass } from './ui/styles'

interface BookingRowProps {
  booking: Booking
  onCancel: (booking: Booking) => void
}

/**
 * One booking. `canCancel` comes from the server, which checks the event's *current* start
 * time, so the button never disagrees with what cancelling would actually do.
 */
export function BookingRow({ booking, onCancel }: BookingRowProps) {
  const cancelled = booking.status === 'cancelled'

  return (
    <li className={`${cardClass} p-5 ${cancelled ? 'opacity-80' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">{booking.event.name}</h2>
            <Badge tone={cancelled ? 'neutral' : 'success'}>
              {cancelled ? 'Cancelled' : 'Confirmed'}
            </Badge>
          </div>
          <p className="font-mono text-xs text-slate-500">{booking.event.eventCode}</p>
          <p className="text-sm text-slate-600">
            {booking.event.venue} · {formatDateTime(booking.event.dateTime)}
          </p>
          <p className="text-xs text-slate-500">
            Booked {formatDateTime(booking.bookedAt)}
            {booking.cancelledAt === undefined
              ? null
              : ` · Cancelled ${formatDateTime(booking.cancelledAt)}`}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm text-slate-600">
            {booking.tickets} × {formatINR(booking.unitPrice)}
          </p>
          <p className="text-lg font-semibold text-slate-900">{formatINR(booking.totalPrice)}</p>
          <p className="text-xs text-slate-500">
            {booking.tickets} {pluralise(booking.tickets, 'ticket')}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          {cancelled
            ? 'The seats from this booking are back on sale.'
            : booking.canCancel
              ? 'You can cancel until the event starts.'
              : 'Cancelling is closed because the event has started.'}
        </p>
        {booking.canCancel ? (
          <Button variant="secondary" size="sm" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        ) : null}
      </div>
    </li>
  )
}
