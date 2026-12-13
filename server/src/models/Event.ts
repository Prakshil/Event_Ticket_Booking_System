import { model, Schema, type HydratedDocument } from 'mongoose'

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const
export type EventCategory = (typeof EVENT_CATEGORIES)[number]

/** Shared with the validator so the last line of defence cannot drift from the first. */
export const EVENT_CODE_PATTERN = /^[A-Z0-9-]{3,24}$/

export interface EventAttrs {
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: Date
  price: number
  seatsAvailable: number
}

const eventSchema = new Schema<EventAttrs>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: EVENT_CODE_PATTERN,
    },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: [...EVENT_CATEGORIES], required: true },
    dateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
)

// The list sorts by dateTime and search filters on category; both need an index.
eventSchema.index({ dateTime: 1 })
eventSchema.index({ category: 1 })

export type EventDoc = HydratedDocument<EventAttrs>

export interface PublicEvent {
  id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: string
  price: number
  seatsAvailable: number
  soldOut: boolean
}

export function toPublicEvent(event: EventDoc): PublicEvent {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    // A JSON string, so the wire format does not depend on Express's Date serialisation.
    dateTime: event.dateTime.toISOString(),
    price: event.price,
    seatsAvailable: event.seatsAvailable,
    // Derived, never stored: it cannot go stale.
    soldOut: event.seatsAvailable === 0,
  }
}

export const Event = model<EventAttrs>('Event', eventSchema)
