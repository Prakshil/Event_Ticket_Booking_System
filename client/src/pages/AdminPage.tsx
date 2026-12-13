import { useState } from 'react'
import { addSeats, createEvent, deleteEvent, listEvents, updateEvent } from '../api/events'
import { AddSeatsDialog } from '../components/AddSeatsDialog'
import { AdminEventsTable } from '../components/AdminEventsTable'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EditEventDialog } from '../components/EditEventDialog'
import { EventBookingsDialog } from '../components/EventBookingsDialog'
import { EventForm } from '../components/EventForm'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { cardClass, pageClass } from '../components/ui/styles'
import { errorMessage } from '../lib/errors'
import { pluralise } from '../lib/format'
import { useAsyncData } from '../lib/useAsyncData'
import type { Event, EventInput } from '../types'

/**
 * Admin console: publish, edit, delete and restock events. Every action re-reads the list
 * from the server afterwards, because seats and codes are shared state that the client
 * must never guess at.
 */
export function AdminPage() {
  const { data, error, loading, reload } = useAsyncData<Event[]>(listEvents)
  const events = data ?? []

  const [notice, setNotice] = useState<string | null>(null)
  const [formVersion, setFormVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const [editing, setEditing] = useState<Event | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const [seating, setSeating] = useState<Event | null>(null)
  const [addingSeats, setAddingSeats] = useState(false)
  const [seatsError, setSeatsError] = useState<string | null>(null)

  const [deleting, setDeleting] = useState<Event | null>(null)
  const [removing, setRemoving] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [viewingBookings, setViewingBookings] = useState<Event | null>(null)

  async function handleCreate(values: EventInput) {
    setCreating(true)
    setCreateError(null)

    try {
      const created = await createEvent(values)
      setNotice(`Created ${created.eventCode} with ${created.seatsAvailable} seats.`)
      // A new key remounts the form, which is how it resets to blank after a success.
      setFormVersion((current) => current + 1)
      reload()
    } catch (cause) {
      setCreateError(errorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  async function handleUpdate(values: EventInput) {
    if (editing === null) return

    // PUT never changes seats — that is what add-seats is for. Dropping the key keeps the
    // request honest even though the shared form always produces it.
    const { seatsAvailable: _seats, ...patch } = values

    setSavingEdit(true)
    setEditError(null)

    try {
      const updated = await updateEvent(editing.id, patch)
      setEditing(null)
      setNotice(`Saved changes to ${updated.eventCode}.`)
      reload()
    } catch (cause) {
      setEditError(errorMessage(cause))
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleAddSeats(seats: number) {
    if (seating === null) return

    setAddingSeats(true)
    setSeatsError(null)

    try {
      const updated = await addSeats(seating.id, seats)
      setSeating(null)
      setNotice(
        `Added ${seats} ${pluralise(seats, 'seat')} to ${updated.eventCode}; ${updated.seatsAvailable} now available.`,
      )
      reload()
    } catch (cause) {
      setSeatsError(errorMessage(cause))
    } finally {
      setAddingSeats(false)
    }
  }

  async function handleDelete() {
    if (deleting === null) return

    const { id, eventCode } = deleting
    setRemoving(true)
    setDeleteError(null)

    try {
      await deleteEvent(id)
      setDeleting(null)
      setNotice(`Deleted ${eventCode}.`)
      reload()
    } catch (cause) {
      // 409 here means at least one booking exists, cancelled ones included.
      setDeleteError(errorMessage(cause))
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className={pageClass}>
      <div className="border-b border-stone-200/85 pb-6">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-teal-800">
          Administration
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-stone-900">
          Manage events
        </h1>
        <p className="mt-1.5 text-sm text-stone-600">
          Publish new events, correct details, restock seats or remove an event that nobody
          has booked.
        </p>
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

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className={`${cardClass} h-fit p-5`} aria-labelledby="create-heading">
          <h2 id="create-heading" className="text-base font-semibold text-stone-900">
            Publish an event
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            The code becomes the event's identity, so it must be unique.
          </p>
          <div className="mt-4">
            <EventForm
              key={formVersion}
              busy={creating}
              error={createError}
              submitLabel="Create event"
              onSubmit={handleCreate}
            />
          </div>
        </section>

        <section aria-labelledby="catalogue-heading" className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 id="catalogue-heading" className="text-base font-semibold text-stone-900">
              Upcoming events
            </h2>
            <span className="text-xs text-stone-500">
              {events.length} {pluralise(events.length, 'event')}
            </span>
          </div>

          {loading && data === null ? (
            <div className={`${cardClass} space-y-3 p-5`}>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              title="No events published yet"
              description="Create the first event with the form on the left and it will appear here immediately."
            />
          ) : (
            <AdminEventsTable
              events={events}
              onViewBookings={(event) => setViewingBookings(event)}
              onEdit={(event) => {
                setEditError(null)
                setEditing(event)
              }}
              onAddSeats={(event) => {
                setSeatsError(null)
                setSeating(event)
              }}
              onDelete={(event) => {
                setDeleteError(null)
                setDeleting(event)
              }}
            />
          )}
        </section>
      </div>

      {editing === null ? null : (
        <EditEventDialog
          event={editing}
          busy={savingEdit}
          error={editError}
          onSubmit={handleUpdate}
          onClose={() => {
            setEditing(null)
            setEditError(null)
          }}
        />
      )}

      {seating === null ? null : (
        <AddSeatsDialog
          event={seating}
          busy={addingSeats}
          error={seatsError}
          onAdd={handleAddSeats}
          onClose={() => {
            setSeating(null)
            setSeatsError(null)
          }}
        />
      )}

      {deleting === null ? null : (
        <ConfirmDialog
          title={`Delete ${deleting.eventCode}?`}
          description={`${deleting.name} will be removed. Events with any booking cannot be deleted, and that includes cancelled bookings.`}
          confirmLabel="Delete event"
          busy={removing}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={() => {
            setDeleting(null)
            setDeleteError(null)
          }}
        />
      )}

      {viewingBookings === null ? null : (
        <EventBookingsDialog
          event={viewingBookings}
          onClose={() => setViewingBookings(null)}
        />
      )}
    </div>
  )
}
