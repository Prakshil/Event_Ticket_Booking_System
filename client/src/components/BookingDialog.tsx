import { useState, type FormEvent } from 'react'
import { bookEvent } from '../api/bookings'
import { errorMessage } from '../lib/errors'
import { formatINR, pluralise } from '../lib/format'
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
      description={`${event.venue} · ${formatINR(event.price)} per ticket · ${max} ${pluralise(max, 'seat')} left`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error === null ? null : <Alert tone="error">{error}</Alert>}

        <Field label="Tickets" htmlFor="tickets" hint={`Maximum ${max}.`}>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => step(-1)}
              disabled={parsed <= 1 || busy}
              aria-label="One fewer ticket"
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
              className={`${inputClass} w-24 text-center`}
              autoFocus
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => step(1)}
              disabled={parsed >= max || busy}
              aria-label="One more ticket"
            >
              +
            </Button>
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <span className="text-sm text-slate-600">Total</span>
          <span className="text-lg font-semibold text-slate-900">{formatINR(total)}</span>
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
