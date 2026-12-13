import { useState, type FormEvent } from 'react'
import { bookEvent } from '../api/bookings'
import { errorMessage } from '../lib/errors'
import { formatDateTime, formatINR, pluralise } from '../lib/format'
import type { Event } from '../types'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Dialog } from './ui/Dialog'
import { Field } from './ui/Field'
import { inputClass } from './ui/styles'

interface BookingDialogProps {
  event: Event
  onClose: () => void
  onBooked: (tickets: number) => void
  /** Called after a refused booking: the seat count behind the dialog is stale. */
  onRefresh: () => void
}

/**
 * Mounted only while a booking is open, so a fresh ticket count is the default state and
 * there is no reset effect to forget.
 */
export function BookingDialog({ event, onClose, onBooked, onRefresh }: BookingDialogProps) {
  const [tickets, setTickets] = useState('1')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const max = event.seatsAvailable
  const parsed = Number(tickets)
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= max
  const total = valid ? parsed * event.price : 0

  function step(delta: number) {
    const current = Number.isFinite(parsed) ? parsed : 1
    const next = Math.min(max, Math.max(1, current + delta))
    setTickets(String(next))
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()

    // The server re-checks all of this; the client check just avoids a pointless request.
    if (!valid) {
      setError(`Choose a whole number between 1 and ${max}.`)
      return
    }

    setBusy(true)
    setError(null)

    try {
      await bookEvent(event.id, parsed)
      onBooked(parsed)
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
      onRefresh()
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={event.name}
      description={`${event.venue} · ${formatDateTime(event.dateTime)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error === null ? null : <Alert tone="error">{error}</Alert>}

        <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
          <span className="font-mono font-medium text-stone-800">{event.eventCode}</span>
          <span>
            {formatINR(event.price)} per ticket · {max} {pluralise(max, 'seat')} left
          </span>
        </div>

        <Field label="Number of tickets" htmlFor="tickets" hint={`Up to ${max} available.`}>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => step(-1)}
              disabled={parsed <= 1 || busy}
              aria-label="One fewer ticket"
              className="size-10 px-0 text-base"
            >
              −
            </Button>
            <input
              id="tickets"
              type="number"
              min={1}
              max={max}
              step={1}
              inputMode="numeric"
              value={tickets}
              onChange={(changeEvent) => setTickets(changeEvent.target.value)}
              className={`${inputClass} w-24 text-center font-semibold tabular-nums`}
              autoFocus
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => step(1)}
              disabled={parsed >= max || busy}
              aria-label="One more ticket"
              className="size-10 px-0 text-base"
            >
              +
            </Button>
          </div>
        </Field>

        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3.5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>
              {valid ? `${parsed} × ${formatINR(event.price)}` : 'Enter a valid quantity'}
            </span>
            <span>All-inclusive INR</span>
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-stone-200 pt-2">
            <span className="text-sm font-medium text-stone-700">Total payable</span>
            <span className="font-display text-2xl font-bold tabular-nums text-stone-900">
              {formatINR(total)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" busy={busy} disabled={!valid}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
