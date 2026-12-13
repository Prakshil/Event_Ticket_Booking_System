import { useState, type FormEvent } from 'react'
import type { Event } from '../types'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Dialog } from './ui/Dialog'
import { Field } from './ui/Field'
import { inputClass } from './ui/styles'

interface AddSeatsDialogProps {
  event: Event
  busy: boolean
  error: string | null
  onAdd: (seats: number) => void
  onClose: () => void
}

/**
 * Additive only. The server refuses this for a past event with 409, which is shown inline
 * instead of closing the dialog and losing the reason.
 */
export function AddSeatsDialog({ event, busy, error, onAdd, onClose }: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const parsed = Number(seats)
  const valid = Number.isInteger(parsed) && parsed >= 1
  const message = localError ?? error

  function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()

    if (!valid) {
      setLocalError('Enter a whole number of seats, at least 1.')
      return
    }

    setLocalError(null)
    onAdd(parsed)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Add seats to ${event.eventCode}`}
      description={`${event.name} currently has ${event.seatsAvailable} seats available.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {message === null ? null : <Alert tone="error">{message}</Alert>}

        <Field
          label="Seats to add"
          htmlFor="add-seats"
          hint={valid ? `New total: ${event.seatsAvailable + parsed}` : 'At least 1.'}
        >
          <input
            id="add-seats"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={seats}
            onChange={(changeEvent) => setSeats(changeEvent.target.value)}
            className={inputClass}
            autoFocus
          />
        </Field>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" busy={busy} disabled={!valid}>
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
