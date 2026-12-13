import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelBooking, listMyBookings } from '../api/bookings'
import { BookingRow } from '../components/BookingRow'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { cardClass, pageClass } from '../components/ui/styles'
import { errorMessage } from '../lib/errors'
import { formatINR, pluralise } from '../lib/format'
import { useAsyncData } from '../lib/useAsyncData'
import type { Booking } from '../types'

export function MyBookingsPage() {
  const { data, error, loading, reload } = useAsyncData<Booking[]>(listMyBookings)

  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const bookings = data ?? []
  const confirmed = bookings.filter((booking) => booking.status === 'confirmed')
  const ticketCount = confirmed.reduce((total, booking) => total + booking.tickets, 0)
  const totalSpend = confirmed.reduce((total, booking) => total + booking.totalPrice, 0)

  async function handleConfirmCancel() {
    if (cancelling === null) return

    setBusy(true)
    setCancelError(null)

    try {
      const updated = await cancelBooking(cancelling.id)
      setCancelling(null)
      setNotice(
        `Cancelled ${updated.tickets} ${pluralise(updated.tickets, 'ticket')} for ${updated.event.name}. Those seats are back on sale.`,
      )
      reload()
    } catch (cause) {
      // 409 means the booking was already cancelled or the event has started — either way
      // the list on screen is out of date, so re-read it instead of guessing.
      setCancelError(errorMessage(cause))
      reload()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={pageClass}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">My bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            {bookingSummary(confirmed.length, ticketCount, totalSpend)}
          </p>
        </div>
        <Link
          to="/events"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
        >
          Browse events
        </Link>
      </div>

      {notice === null ? null : (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      {error === null ? null : (
        <div className="mt-4 space-y-2">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading && data === null ? (
          <div className="space-y-3">
            <div className={`${cardClass} space-y-3 p-5`}>
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
            <div className={`${cardClass} space-y-3 p-5`}>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Pick an event, choose how many seats you need and your booking will show up here."
            action={
              <Link
                to="/events"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Browse events
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {bookings.map((booking) => (
              <BookingRow
                key={booking.id}
                booking={booking}
                onCancel={(target) => {
                  setCancelError(null)
                  setCancelling(target)
                }}
              />
            ))}
          </ul>
        )}
      </div>

      {cancelling === null ? null : (
        <ConfirmDialog
          title={`Cancel booking for ${cancelling.event.name}?`}
          description={`${cancelling.tickets} ${pluralise(cancelling.tickets, 'ticket')} worth ${formatINR(cancelling.totalPrice)} will be released. This cannot be undone.`}
          confirmLabel="Cancel booking"
          busy={busy}
          error={cancelError}
          onConfirm={handleConfirmCancel}
          onClose={() => {
            setCancelling(null)
            setCancelError(null)
          }}
        />
      )}
    </div>
  )
}

function bookingSummary(confirmedCount: number, tickets: number, spend: number): string {
  if (confirmedCount === 0) return 'Nothing booked right now.'

  return [
    `${confirmedCount} ${pluralise(confirmedCount, 'booking')}`,
    `${tickets} ${pluralise(tickets, 'ticket')}`,
    formatINR(spend),
  ].join(' · ')
}
