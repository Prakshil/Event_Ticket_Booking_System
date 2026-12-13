import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelBooking, listMyBookings } from '../api/bookings'
import { BookingRow } from '../components/BookingRow'
import { CancelBookingDialog } from '../components/CancelBookingDialog'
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

  async function handleConfirmCancel(ticketsToCancel: number) {
    if (cancelling === null) return

    setBusy(true)
    setCancelError(null)

    try {
      const updated = await cancelBooking(cancelling.id, ticketsToCancel)
      setCancelling(null)
      if (updated.status === 'cancelled') {
        setNotice(
          `Cancelled ${ticketsToCancel} ${pluralise(ticketsToCancel, 'ticket')} for ${updated.event.name}. Those seats are back on sale.`,
        )
      } else {
        setNotice(
          `Cancelled ${ticketsToCancel} ${pluralise(ticketsToCancel, 'ticket')} for ${updated.event.name}. You still hold ${updated.tickets} ${pluralise(updated.tickets, 'ticket')}.`,
        )
      }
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200/85 pb-6">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-teal-800">
            Your passes
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            My bookings
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Active reservations and past cancellations, newest first.
          </p>
        </div>

        <Link
          to="/events"
          className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 shadow-xs transition hover:bg-stone-100/80"
        >
          Browse events
        </Link>
      </div>

      {bookings.length > 0 ? (
        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className={`${cardClass} px-5 py-4`}>
            <dt className="text-xs font-medium text-stone-500">Confirmed passes</dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-stone-900">
              {confirmed.length}
            </dd>
          </div>
          <div className={`${cardClass} px-5 py-4`}>
            <dt className="text-xs font-medium text-stone-500">Active tickets</dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-stone-900">
              {ticketCount}
            </dd>
          </div>
          <div className={`${cardClass} px-5 py-4`}>
            <dt className="text-xs font-medium text-stone-500">Total active spend</dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-stone-900">
              {formatINR(totalSpend)}
            </dd>
          </div>
        </dl>
      ) : null}

      {notice === null ? null : (
        <div className="mt-5">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      {error === null ? null : (
        <div className="mt-5 space-y-2">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading && data === null ? (
          <div className="space-y-4">
            <div className={`${cardClass} space-y-3 p-6`}>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <div className={`${cardClass} space-y-3 p-6`}>
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Pick an event, choose how many seats you need and your booking pass will show up here."
            action={
              <Link
                to="/events"
                className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800"
              >
                Browse events
              </Link>
            }
          />
        ) : (
          <ul className="space-y-4">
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
        <CancelBookingDialog
          booking={cancelling}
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
