import { useState, type FormEvent } from 'react'
import {
  EVENT_CATEGORIES,
  type Event,
  type EventCategory,
  type EventInput,
} from '../types'
import {
  categoryLabel,
  fromDateTimeLocalValue,
  nowAsDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../lib/format'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Field } from './ui/Field'
import { inputClass, selectClass } from './ui/styles'

interface EventFormProps {
  /** Present when editing. Seats are owned by "Add seats", so the field is hidden. */
  initial?: Event
  busy: boolean
  /** Server message, e.g. a duplicate event code. */
  error: string | null
  submitLabel: string
  onSubmit: (values: EventInput) => void | Promise<void>
  onCancel?: () => void
}

interface FormState {
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
  price: string
  seatsAvailable: string
}

function initialState(initial?: Event): FormState {
  if (initial === undefined) {
    return {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTime: '',
      price: '',
      seatsAvailable: '',
    }
  }

  return {
    eventCode: initial.eventCode,
    name: initial.name,
    venue: initial.venue,
    category: initial.category,
    dateTime: toDateTimeLocalValue(initial.dateTime),
    price: String(initial.price),
    seatsAvailable: String(initial.seatsAvailable),
  }
}

/**
 * One form for create and edit. It collects values and does the cheap client-side checks;
 * every rule that matters (unique code, future date, integer money) is still enforced by
 * the server, whose message is rendered as-is.
 */
export function EventForm({
  initial,
  busy,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const [form, setForm] = useState<FormState>(() => initialState(initial))
  const [localError, setLocalError] = useState<string | null>(null)

  const isEdit = initial !== undefined
  const message = localError ?? error

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const price = Number(form.price)
    const seats = Number(form.seatsAvailable)

    if (form.dateTime === '') {
      setLocalError('Choose the date and time the event starts.')
      return
    }
    if (new Date(form.dateTime).getTime() <= Date.now()) {
      setLocalError('The start date must be in the future.')
      return
    }
    if (!Number.isInteger(price) || price < 0) {
      setLocalError('Price must be a whole number of rupees, 0 or more.')
      return
    }
    if (!isEdit && (!Number.isInteger(seats) || seats < 0)) {
      setLocalError('Seats must be a whole number, 0 or more.')
      return
    }

    setLocalError(null)

    void onSubmit({
      eventCode: form.eventCode.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: fromDateTimeLocalValue(form.dateTime),
      price,
      // The page drops this key in edit mode; it is only meaningful on create.
      seatsAvailable: isEdit ? initial.seatsAvailable : seats,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message === null ? null : <Alert tone="error">{message}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Event code"
          htmlFor="event-code"
          hint="3–24 characters: A–Z, 0–9 and hyphens."
        >
          <input
            id="event-code"
            value={form.eventCode}
            onChange={(event) => set('eventCode', event.target.value.toUpperCase())}
            required
            minLength={3}
            maxLength={24}
            pattern="[A-Za-z0-9-]{3,24}"
            placeholder="NOVA-2026"
            autoComplete="off"
            className={`${inputClass} font-mono`}
          />
        </Field>

        <Field label="Category" htmlFor="event-category">
          <select
            id="event-category"
            value={form.category}
            onChange={(event) => set('category', event.target.value as EventCategory)}
            className={selectClass}
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {categoryLabel(category)}
              </option>
            ))}
          </select>
        </Field>

        <div className="sm:col-span-2">
          <Field label="Name" htmlFor="event-name">
            <input
              id="event-name"
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              required
              maxLength={160}
              placeholder="Nova Live 2026"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field label="Venue" htmlFor="event-venue">
            <input
              id="event-venue"
              value={form.venue}
              onChange={(event) => set('venue', event.target.value)}
              required
              maxLength={160}
              placeholder="Jio World Garden, Mumbai"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Starts" htmlFor="event-date">
          <input
            id="event-date"
            type="datetime-local"
            value={form.dateTime}
            onChange={(event) => set('dateTime', event.target.value)}
            min={nowAsDateTimeLocalValue()}
            required
            className={inputClass}
          />
        </Field>

        <Field label="Price (₹)" htmlFor="event-price" hint="Whole rupees per ticket.">
          <input
            id="event-price"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={form.price}
            onChange={(event) => set('price', event.target.value)}
            required
            placeholder="2500"
            className={inputClass}
          />
        </Field>

        {isEdit ? null : (
          <Field label="Seats available" htmlFor="event-seats">
            <input
              id="event-seats"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.seatsAvailable}
              onChange={(event) => set('seatsAvailable', event.target.value)}
              required
              placeholder="50"
              className={inputClass}
            />
          </Field>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {onCancel === undefined ? null : (
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button type="submit" busy={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
