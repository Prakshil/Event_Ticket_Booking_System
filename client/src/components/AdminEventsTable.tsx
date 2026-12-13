import { formatDateTime, formatINR, hasStarted } from '../lib/format'
import type { Event } from '../types'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'

interface AdminEventsTableProps {
  events: Event[]
  onEdit: (event: Event) => void
  onAddSeats: (event: Event) => void
  onDelete: (event: Event) => void
}

/**
 * Admin inventory view. `GET /events` only returns upcoming events, so this table is the
 * live catalogue rather than a full audit history — matching the API contract exactly.
 */
export function AdminEventsTable({
  events,
  onEdit,
  onAddSeats,
  onDelete,
}: AdminEventsTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <caption className="sr-only">Upcoming events you can manage</caption>
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Event</th>
            <th scope="col" className="px-4 py-3 font-semibold">Starts</th>
            <th scope="col" className="px-4 py-3 font-semibold">Price</th>
            <th scope="col" className="px-4 py-3 font-semibold">Seats</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id} className="align-top">
              <td className="px-4 py-3">
                <p className="font-medium text-slate-900">{event.name}</p>
                <p className="font-mono text-xs text-slate-500">{event.eventCode}</p>
                <p className="text-xs text-slate-500">{event.venue}</p>
              </td>
              <td className="px-4 py-3 text-slate-600">
                {formatDateTime(event.dateTime)}
                {hasStarted(event.dateTime) ? (
                  <div className="mt-1">
                    <Badge tone="neutral">Started</Badge>
                  </div>
                ) : null}
              </td>
              <td className="px-4 py-3 text-slate-600">{formatINR(event.price)}</td>
              <td className="px-4 py-3">
                {event.soldOut ? (
                  <Badge tone="warning">Sold out</Badge>
                ) : (
                  <span className="text-slate-600">{event.seatsAvailable}</span>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => onEdit(event)}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onAddSeats(event)}>
                    Add seats
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => onDelete(event)}>
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
