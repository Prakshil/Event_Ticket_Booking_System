import type { QueryFilter } from 'mongoose'
import { Booking } from '../models/Booking'
import { Event, toPublicEvent, type EventAttrs, type PublicEvent } from '../models/Event'
import { AppError } from '../utils/AppError'
import { isDuplicateKeyError } from '../utils/mongoErrors'
import type {
  AddSeatsInput,
  CreateEventInput,
  EventSearchQuery,
  UpdateEventInput,
} from '../validators/event.validator'

const OBJECT_ID = /^[0-9a-fA-F]{24}$/

/**
 * A malformed id cannot name a resource, so it is a 404 like any other "not found" —
 * and it never reaches Mongoose as a cast error that would surface as a 500.
 */
function assertObjectId(id: unknown): asserts id is string {
  if (typeof id !== 'string' || !OBJECT_ID.test(id)) throw new AppError(404, 'Event not found')
}

/** Without this, "(" typed into a search box becomes an invalid RegExp and the request 500s. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function duplicateCodeMessage(eventCode: string): string {
  return `Event code ${eventCode} already exists`
}

export async function createEvent(input: CreateEventInput): Promise<PublicEvent> {
  // The unique index is the race-free guarantee; this pre-check only turns the common
  // case into a clear 409 instead of a driver error.
  if (await Event.exists({ eventCode: input.eventCode })) {
    throw new AppError(409, duplicateCodeMessage(input.eventCode))
  }

  try {
    return toPublicEvent(await Event.create(input))
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new AppError(409, duplicateCodeMessage(input.eventCode))
    throw error
  }
}

export async function listEvents(): Promise<PublicEvent[]> {
  // Upcoming is strict: an event that started this second is history.
  const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 })
  return events.map(toPublicEvent)
}

export async function searchEvents(query: EventSearchQuery): Promise<PublicEvent[]> {
  const filter: QueryFilter<EventAttrs> = {}

  if (query.name) filter.name = { $regex: escapeRegex(query.name), $options: 'i' }
  if (query.venue) filter.venue = { $regex: escapeRegex(query.venue), $options: 'i' }
  if (query.category) filter.category = query.category

  const price: { $gte?: number; $lte?: number } = {}
  if (query.priceMin !== undefined) price.$gte = query.priceMin
  if (query.priceMax !== undefined) price.$lte = query.priceMax
  if (Object.keys(price).length > 0) filter.price = price

  // Both operators may apply: $gt: now keeps search upcoming-only, while $gte: dateFrom
  // narrows the window when the caller asks for a later start.
  const dateTime: { $gt: Date; $gte?: Date; $lte?: Date } = { $gt: new Date() }
  if (query.dateFrom) dateTime.$gte = query.dateFrom
  if (query.dateTo) dateTime.$lte = query.dateTo
  filter.dateTime = dateTime

  const events = await Event.find(filter).sort({ dateTime: 1 })
  return events.map(toPublicEvent)
}

export async function getEvent(id: unknown): Promise<PublicEvent> {
  assertObjectId(id)

  const event = await Event.findById(id)
  if (!event) throw new AppError(404, 'Event not found')

  return toPublicEvent(event)
}

export async function updateEvent(
  id: unknown,
  input: UpdateEventInput,
): Promise<PublicEvent> {
  assertObjectId(id)

  // Existence first, so 404 keeps precedence over the 409 duplicate check.
  if (!(await Event.exists({ _id: id }))) throw new AppError(404, 'Event not found')

  if (
    input.eventCode &&
    (await Event.exists({ eventCode: input.eventCode, _id: { $ne: id } }))
  ) {
    throw new AppError(409, duplicateCodeMessage(input.eventCode))
  }

  try {
    const event = await Event.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    )

    // Deleted between the check above and this write.
    if (!event) throw new AppError(404, 'Event not found')

    return toPublicEvent(event)
  } catch (error) {
    if (error instanceof AppError) throw error
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, duplicateCodeMessage(input.eventCode ?? 'that'))
    }
    throw error
  }
}

export async function deleteEvent(id: unknown): Promise<void> {
  assertObjectId(id)

  // 404 first: an unknown id must not be described as "has bookings".
  if (!(await Event.exists({ _id: id }))) throw new AppError(404, 'Event not found')

  // D9: any booking blocks deletion, cancelled ones included — they are part of the
  // event's history and the booking document points at this event.
  if (await Booking.exists({ eventId: id })) {
    throw new AppError(409, 'This event has bookings and cannot be deleted')
  }

  await Event.findByIdAndDelete(id)
}

export async function addSeats(
  id: unknown,
  input: AddSeatsInput,
): Promise<PublicEvent> {
  assertObjectId(id)

  // One atomic conditional update: the seats move only for an event that has not started.
  const event = await Event.findOneAndUpdate(
    { _id: id, dateTime: { $gt: new Date() } },
    { $inc: { seatsAvailable: input.seats } },
    { returnDocument: 'after' },
  )
  if (event) return toPublicEvent(event)

  // Nothing matched, so read again only to choose the right message (404 vs 409).
  const existing = await Event.findById(id).select('dateTime')
  if (!existing) throw new AppError(404, 'Event not found')

  throw new AppError(409, 'Seats cannot be added to an event that has already started')
}
