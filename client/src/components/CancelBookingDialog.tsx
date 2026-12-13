import { useState, type FormEvent } from 'react'
import { formatINR, pluralise } from '../lib/format'
import type { Booking } from '../types'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Dialog } from './ui/Dialog'
import { Field } from './ui/Field'
import { inputClass } from './ui/styles'

interface CancelBookingDialogProps {
  booking: Booking
  busy: boolean
  error: string | null
  onConfirm: (tickets: number) => void
  onClose: () => void
}

/**
 * Allows cancelling either all remaining tickets or a chosen subset (e.g. 3 of 5).
 * Mounted only while cancelling so default count always starts at `booking.tickets`.
 */
export function CancelBookingDialog({
  booking,
  busy,
  error,
  onConfirm,
  onClose,
}: CancelBookingDialogProps) {
  const max = booking.tickets
  const [tickets, setTickets] = useState(String(max))
  const [localError, setLocalError] = useState<string | null>(null)

  const parsed = Number(tickets)
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= max
  const remaining = valid ? max - parsed : max
  const releaseValue = valid ? parsed * booking.unitPrice : 0
  const message = localError ?? error

  function step(delta: number) {
    const current = Number.isFinite(parsed) ? parsed : max
    const next = Math.min(max, Math.max(1, current + delta))
    setLocalError(null)
    setTickets(String(next))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!valid) {
      setLocalError(`Choose a whole number between 1 and ${max}.`)
      return
    }

    setLocalError(null)
    onConfirm(parsed)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Cancel tickets · ${booking.event.name}`}
      description={`You currently hold ${max} ${pluralise(max, 'ticket')} at ${formatINR(booking.unitPrice)} each.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {message === null ? null : <Alert tone="error">{message}</Alert>}

        {max > 1 ? (
          <Field
            label="Tickets to cancel"
            htmlFor="cancel-tickets"
            hint={`Choose between 1 and ${max}.`}
          >
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => step(-1)}
                disabled={parsed <= 1 || busy}
                aria-label="Cancel one fewer ticket"
                className="size-10 px-0 text-base"
              >
                −
              </Button>
              <input
                id="cancel-tickets"
                type="number"
                min={1}
                max={max}
                step={1}
                inputMode="numeric"
                value={tickets}
                onChange={(changeEvent) => {
                  setLocalError(null)
                  setTickets(changeEvent.target.value)
                }}
                className={`${inputClass} w-24 text-center font-semibold tabular-nums`}
                autoFocus
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => step(1)}
                disabled={parsed >= max || busy}
                aria-label="Cancel one more ticket"
                className="size-10 px-0 text-base"
              >
                +
              </Button>
            </div>
          </Field>
        ) : null}

        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-3.5 text-sm">
          <div className="flex items-center justify-between text-stone-600">
            <span>Seats released</span>
            <span className="font-semibold tabular-nums text-stone-900">
              {valid ? `${parsed} ${pluralise(parsed, 'ticket')}` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-600">
            <span>Remaining on booking</span>
            <span className="font-semibold tabular-nums text-stone-900">
              {valid
                ? remaining === 0
                  ? '0 (booking will be cancelled)'
                  : `${remaining} ${pluralise(remaining, 'ticket')}`
                : '—'}
            </span>
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-stone-200 pt-2">
            <span className="font-medium text-stone-700">Released value</span>
            <span className="font-display text-xl font-bold tabular-nums text-stone-900">
              {formatINR(releaseValue)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep tickets
          </Button>
          <Button type="submit" variant="danger" busy={busy} disabled={!valid}>
            {valid && remaining > 0
              ? `Cancel ${parsed} ${pluralise(parsed, 'ticket')}`
              : 'Cancel booking'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
