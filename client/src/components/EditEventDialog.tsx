import type { Event, EventInput } from '../types'
import { EventForm } from './EventForm'
import { Dialog } from './ui/Dialog'

interface EditEventDialogProps {
  event: Event
  busy: boolean
  error: string | null
  onSubmit: (values: EventInput) => void | Promise<void>
  onClose: () => void
}

/** Editing is a modal so the admin keeps the table in view behind it. */
export function EditEventDialog({
  event,
  busy,
  error,
  onSubmit,
  onClose,
}: EditEventDialogProps) {
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Edit ${event.eventCode}`}
      description="Seat counts are changed with Add seats, so the form leaves that number alone."
    >
      <EventForm
        initial={event}
        busy={busy}
        error={error}
        submitLabel="Save changes"
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Dialog>
  )
}
