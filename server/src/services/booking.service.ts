import { Types } from 'mongoose'
import {
  Booking,
  toEventBookingAttendee,
  toPublicBooking,
  type EventBookingAttendee,
  type PublicBooking,
} from '../models/Booking'
import { Event } from '../models/Event'
import { User } from '../models/User'
import { AppError } from '../utils/AppError'
import type { BookTicketsInput } from '../validators/booking.validator'

const OBJECT_ID = /^[0-9a-fA-F]{24}$/

/**
 * A malformed id cannot name a resource, so it is a 404 like any other "not found" —
 * and it never reaches Mongoose as a cast error that would surface as a 500.
 */
function assertObjectId(id: unknown, message: string): asserts id is string {
  if (typeof id !== 'string' || !OBJECT_ID.test(id)) throw new AppError(404, message)
}

const toObjectId = (value: string): Types.ObjectId => new Types.ObjectId(value)

/**
 * Takes the seats and writes the booking.
 *
 * Overselling is prevented by the conditional `$inc`: the filter re-checks, inside the
 * single write, that the event has not started and still has enough seats. Two racing
 * requests are serialised by the database, so only one can match the filter and the
 * loser gets `null` and writes no booking at all. The pre-read above is only there to
 * choose the right message (404, 409 started) and to learn the price.
 */
export async function bookEvent(
  id: unknown,
  input: BookTicketsInput,
  userId: string,
): Promise<PublicBooking> {
  assertObjectId(id, 'Event not found')

  const event = await Event.findById(id)
  if (!event) throw new AppError(404, 'Event not found')

  if (event.dateTime.getTime() <= Date.now()) {
    throw new AppError(409, 'This event has already started and cannot be booked')
  }

  const taken = await Event.findOneAndUpdate(
    { _id: id, dateTime: { $gt: new Date() }, seatsAvailable: { $gte: input.tickets } },
    { $inc: { seatsAvailable: -input.tickets } },
    { returnDocument: 'after' },
  )

  if (!taken) {
    // Either the start time passed or another request took the seats after our read.
    throw new AppError(409, 'Not enough seats are available for this event')
  }

  try {
    const booking = await Booking.create({
      userId: toObjectId(userId),
      eventId: taken._id,
      tickets: input.tickets,
      unitPrice: event.price,
      totalPrice: event.price * input.tickets,
      bookedAt: new Date(),
      status: 'confirmed',
    })

    return toPublicBooking(booking, taken)
  } catch (error) {
    // The seats are already gone but the booking does not exist, so give them back.
    // Best effort: if this also fails, the log is the only honest record of it.
    await Event.updateOne({ _id: taken._id }, { $inc: { seatsAvailable: input.tickets } })
    console.error('Booking insert failed after seats were taken; seats restored', error)
    throw error
  }
}

export async function listMyBookings(userId: string): Promise<PublicBooking[]> {
  const bookings = await Booking.find({ userId: toObjectId(userId) }).sort({ bookedAt: -1 })
  if (bookings.length === 0) return []

  // One extra query instead of `populate`, so the nested event shape and `canCancel`
  // are built explicitly rather than relying on the driver's serialisation.
  const events = await Event.find({ _id: { $in: bookings.map((booking) => booking.eventId) } })
  const eventsById = new Map(events.map((event) => [event._id.toString(), event]))

  return bookings.flatMap((booking) => {
    const event = eventsById.get(booking.eventId.toString())
    return event ? [toPublicBooking(booking, event)] : []
  })
}

/**
 * Cancels either a portion of a confirmed booking or the whole booking.
 *
 * Partial cancels decrement `tickets` and `totalPrice` only when `tickets > count` so
 * racing requests cannot reduce the booking below 1 or double-refund; full cancels flip
 * `status` atomically while matching the exact `tickets` count before returning seats.
 */
export async function cancelBooking(
  id: unknown,
  userId: string,
  requestedTickets?: number,
): Promise<PublicBooking> {
  assertObjectId(id, 'Booking not found')

  const booking = await Booking.findById(id)
  if (!booking) throw new AppError(404, 'Booking not found')

  if (booking.userId.toString() !== userId) {
    throw new AppError(403, 'You can only cancel your own bookings')
  }

  // Rule R10 uses the event's *current* start time, not the one at booking time.
  const event = await Event.findById(booking.eventId)
  // An event with bookings cannot be deleted, so a missing one means a broken record.
  if (!event) throw new AppError(404, 'Event not found')

  if (booking.status !== 'confirmed') {
    throw new AppError(409, 'This booking has already been cancelled')
  }

  if (event.dateTime.getTime() <= Date.now()) {
    throw new AppError(409, 'This event has already started and cannot be cancelled')
  }

  const ticketsToCancel = requestedTickets ?? booking.tickets
  if (ticketsToCancel > booking.tickets) {
    throw new AppError(409, 'Cannot cancel more tickets than are on this booking')
  }

  if (ticketsToCancel < booking.tickets) {
    const refundAmount = booking.unitPrice * ticketsToCancel
    const updated = await Booking.findOneAndUpdate(
      {
        _id: id,
        userId: toObjectId(userId),
        status: 'confirmed',
        tickets: { $gt: ticketsToCancel },
      },
      { $inc: { tickets: -ticketsToCancel, totalPrice: -refundAmount } },
      { returnDocument: 'after' },
    )

    if (!updated) {
      throw new AppError(409, 'Booking tickets changed; please refresh and try again')
    }

    await Event.updateOne(
      { _id: updated.eventId },
      { $inc: { seatsAvailable: ticketsToCancel } },
    )

    return toPublicBooking(updated, event)
  }

  const cancelled = await Booking.findOneAndUpdate(
    {
      _id: id,
      userId: toObjectId(userId),
      status: 'confirmed',
      tickets: ticketsToCancel,
    },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { returnDocument: 'after' },
  )

  // Lost a race with another cancel: the winner already refunded, so refund nothing.
  if (!cancelled) throw new AppError(409, 'This booking has already been cancelled')

  await Event.updateOne(
    { _id: cancelled.eventId },
    { $inc: { seatsAvailable: ticketsToCancel } },
  )

  return toPublicBooking(cancelled, event)
}

export async function listEventBookings(id: unknown): Promise<EventBookingAttendee[]> {
  assertObjectId(id, 'Event not found')

  if (!(await Event.exists({ _id: id }))) {
    throw new AppError(404, 'Event not found')
  }

  const bookings = await Booking.find({ eventId: toObjectId(id) }).sort({ bookedAt: -1 })
  if (bookings.length === 0) return []

  const users = await User.find({ _id: { $in: bookings.map((booking) => booking.userId) } }).select(
    'name',
  )
  const namesById = new Map(users.map((user) => [user._id.toString(), user.name]))

  return bookings.map((booking) =>
    toEventBookingAttendee(
      booking,
      namesById.get(booking.userId.toString()) ?? 'Unknown attendee',
    ),
  )
}
