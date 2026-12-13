import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import request from 'supertest'
import { app } from '../src/app'
import { User } from '../src/models/User'

const JWT_SECRET = process.env.JWT_SECRET as string
const DAY = 24 * 60 * 60 * 1000

const inDays = (days: number): Date => new Date(Date.now() + days * DAY)

let userCounter = 0

/** Created directly: these tests are about bookings, not about registration. */
async function makeUser(role: 'user' | 'admin' = 'user') {
  userCounter += 1
  const user = await User.create({
    name: role === 'admin' ? 'Ada Admin' : 'Uma User',
    email: `${role}.booking.${userCounter}@example.com`,
    passwordHash: await bcrypt.hash('Secret@123', 4),
    role,
  })

  const token = jwt.sign({ sub: user._id.toString(), role }, JWT_SECRET, { expiresIn: '1h' })
  return { id: user._id.toString(), role, token }
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` })
const unknownId = () => new mongoose.Types.ObjectId().toString()
const bookingsOf = (eventId: string) =>
  mongoose.connection
    .collection('bookings')
    .countDocuments({ eventId: new mongoose.Types.ObjectId(eventId) })

let eventCounter = 0
const newEvent = () => {
  eventCounter += 1
  return {
    eventCode: `BOOK-${eventCounter}`,
    name: 'Nova Nights',
    venue: 'Mumbai Arena',
    category: 'concert',
    dateTime: inDays(60).toISOString(),
    price: 2500,
    seatsAvailable: 50,
  }
}

/** Events are created through the API so these tests exercise real documents. */
async function makeEvent(adminToken: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set(bearer(adminToken))
    .send({ ...newEvent(), ...overrides })

  expect(res.status).toBe(201)
  return res.body as { id: string; eventCode: string; price: number; seatsAvailable: number }
}

/** Seeded through the collection: the API must refuse a past start time. */
async function seedPastEvent(overrides: Record<string, unknown> = {}) {
  eventCounter += 1
  const doc = {
    eventCode: `PAST-${eventCounter}`,
    name: 'Past Nights',
    venue: 'Mumbai Arena',
    category: 'concert',
    dateTime: inDays(-2),
    price: 2500,
    seatsAvailable: 50,
    ...overrides,
  }

  const { insertedId } = await mongoose.connection.collection('events').insertOne({ ...doc })
  return { ...doc, id: insertedId.toString() }
}

/**
 * Moves an event's start time after the fact. The only way to test rule R10, because
 * the API deliberately refuses a past dateTime on create and update.
 */
async function moveEventStart(eventId: string, dateTime: Date) {
  await mongoose.connection
    .collection('events')
    .updateOne({ _id: new mongoose.Types.ObjectId(eventId) }, { $set: { dateTime } })
}

async function insertBooking(userId: string, eventId: string, bookedAt: Date) {
  const { insertedId } = await mongoose.connection.collection('bookings').insertOne({
    userId: new mongoose.Types.ObjectId(userId),
    eventId: new mongoose.Types.ObjectId(eventId),
    tickets: 1,
    unitPrice: 2500,
    totalPrice: 2500,
    bookedAt,
    status: 'confirmed',
  })
  return insertedId.toString()
}

const book = (eventId: string, token: string, tickets: unknown) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets })

const cancel = (bookingId: string, token: string, body?: Record<string, unknown>) => {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token))
  return body === undefined ? req : req.send(body)
}

const seatsOf = async (eventId: string, token: string): Promise<number> => {
  const res = await request(app).get(`/api/events/${eventId}`).set(bearer(token))
  return res.body.seatsAvailable as number
}

describe('booking endpoints require a token', () => {
  it('rejects booking without one', async () => {
    const res = await request(app).post(`/api/events/${unknownId()}/book`).send({ tickets: 1 })
    expect(res.status).toBe(401)
  })

  it('rejects listing my bookings without one', async () => {
    const res = await request(app).get('/api/bookings/me')
    expect(res.status).toBe(401)
  })

  it('rejects cancelling without one', async () => {
    const res = await request(app).post(`/api/bookings/${unknownId()}/cancel`)
    expect(res.status).toBe(401)
  })
})

describe('POST /api/events/:id/book', () => {
  it('takes the requested seats and returns the documented booking shape', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50, price: 2500 })

    const res = await book(event.id, user.token, 2)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      tickets: 2,
      unitPrice: 2500,
      totalPrice: 5000,
      status: 'confirmed',
      // Computed server-side so the client never has to reason about time.
      canCancel: true,
      event: { id: event.id, eventCode: event.eventCode, name: 'Nova Nights' },
    })
    expect(typeof res.body.id).toBe('string')
    expect(Number.isNaN(Date.parse(res.body.bookedAt))).toBe(false)
    expect(await seatsOf(event.id, user.token)).toBe(48)
  })

  it.each([0, -1, 1.5, 'two'])(
    'rejects tickets=%p with 400 and leaves the seats untouched',
    async (tickets) => {
      const user = await makeUser()
      const admin = await makeUser('admin')
      const event = await makeEvent(admin.token, { seatsAvailable: 50 })

      const res = await book(event.id, user.token, tickets)

      expect(res.status).toBe(400)
      expect(typeof res.body.message).toBe('string')
      expect(await seatsOf(event.id, user.token)).toBe(50)
    },
  )

  it('rejects more tickets than are available with 409 and leaves the seats untouched', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 3 })

    const res = await book(event.id, user.token, 4)

    expect(res.status).toBe(409)
    expect(await seatsOf(event.id, user.token)).toBe(3)
    // Rule R6: a rejected request must not leave a booking behind either.
    expect(await bookingsOf(event.id)).toBe(0)
  })

  it('rejects booking an event that already started with 409', async () => {
    const user = await makeUser()
    const past = await seedPastEvent()

    const res = await book(past.id, user.token, 1)

    expect(res.status).toBe(409)
    expect(await bookingsOf(past.id)).toBe(0)
  })

  it('rejects a sold-out event with 409', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 0 })

    const res = await book(event.id, user.token, 1)

    expect(res.status).toBe(409)
  })

  it('rejects a body without tickets with 400', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(user.token))
      .send({})

    expect(res.status).toBe(400)
    expect(await seatsOf(event.id, user.token)).toBe(50)
  })

  it('answers 404 for an event that does not exist', async () => {
    const user = await makeUser()
    const res = await book(unknownId(), user.token, 1)

    expect(res.status).toBe(404)
    expect(typeof res.body.message).toBe('string')
  })

  it('answers 404 for a malformed event id', async () => {
    const user = await makeUser()
    const res = await book('not-an-id', user.token, 1)

    expect(res.status).toBe(404)
  })

  it('persists the full booking record with the price at booking time', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { price: 2500, seatsAvailable: 10 })

    const res = await book(event.id, user.token, 3)
    expect(res.status).toBe(201)

    const stored = await mongoose.connection
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.id as string) })

    expect(stored).toMatchObject({
      userId: new mongoose.Types.ObjectId(user.id),
      eventId: new mongoose.Types.ObjectId(event.id),
      tickets: 3,
      unitPrice: 2500,
      totalPrice: 7500,
      status: 'confirmed',
    })
    // Rule R8: bookedAt is a real timestamp, not a string in the document.
    expect(stored?.bookedAt).toBeInstanceOf(Date)
  })

  it('keeps the booked price after the event price changes', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { price: 2500 })

    const created = await book(event.id, user.token, 2)
    expect(created.status).toBe(201)

    const updated = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(admin.token))
      .send({ price: 9000 })
    expect(updated.status).toBe(200)

    const mine = await request(app).get('/api/bookings/me').set(bearer(user.token))

    expect(mine.status).toBe(200)
    expect(mine.body[0]).toMatchObject({ unitPrice: 2500, totalPrice: 5000 })
  })

  it('never oversells when two requests race for the last seat', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 1 })

    const [first, second] = await Promise.all([
      book(event.id, user.token, 1),
      book(event.id, user.token, 1),
    ])

    const statuses = [first.status, second.status].sort()
    expect(statuses).toEqual([201, 409])
    expect(await seatsOf(event.id, user.token)).toBe(0)
    expect(await bookingsOf(event.id)).toBe(1)
  })
})

describe('GET /api/bookings/me', () => {
  it('returns only the bookings of the caller', async () => {
    const first = await makeUser()
    const second = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const firstBooking = await book(event.id, first.token, 1)
    await book(event.id, second.token, 2)

    const res = await request(app).get('/api/bookings/me').set(bearer(first.token))

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0]).toMatchObject({ id: firstBooking.body.id, tickets: 1 })
  })

  it('lists the newest booking first', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const older = await insertBooking(user.id, event.id, new Date(Date.now() - 2 * DAY))
    const newer = await insertBooking(user.id, event.id, new Date(Date.now() - DAY))

    const res = await request(app).get('/api/bookings/me').set(bearer(user.token))

    expect(res.status).toBe(200)
    expect((res.body as Array<{ id: string }>).map((entry) => entry.id)).toEqual([newer, older])
  })

  it('returns an empty list when the caller has none', async () => {
    const user = await makeUser()
    const res = await request(app).get('/api/bookings/me').set(bearer(user.token))

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })

  it('reports canCancel false once the event has started', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const created = await book(event.id, user.token, 1)
    expect(created.status).toBe(201)

    await moveEventStart(event.id, inDays(-1))

    const res = await request(app).get('/api/bookings/me').set(bearer(user.token))

    expect(res.status).toBe(200)
    expect(res.body[0]).toMatchObject({ status: 'confirmed', canCancel: false })
  })
})

describe('POST /api/bookings/:id/cancel', () => {
  it('marks the booking cancelled and returns the seats', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const created = await book(event.id, user.token, 2)
    expect(await seatsOf(event.id, user.token)).toBe(48)

    const res = await cancel(created.body.id, user.token)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id: created.body.id,
      status: 'cancelled',
      canCancel: false,
      tickets: 2,
      totalPrice: 5000,
    })
    expect(typeof res.body.cancelledAt).toBe('string')
    expect(await seatsOf(event.id, user.token)).toBe(50)
  })

  it('forbids cancelling a booking that belongs to someone else', async () => {
    const owner = await makeUser()
    const other = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const created = await book(event.id, owner.token, 2)

    const res = await cancel(created.body.id, other.token)

    expect(res.status).toBe(403)
    expect(await seatsOf(event.id, other.token)).toBe(48)
  })

  it('rejects a second cancel with 409 and refunds only once', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const created = await book(event.id, user.token, 2)
    expect((await cancel(created.body.id, user.token)).status).toBe(200)

    const second = await cancel(created.body.id, user.token)

    expect(second.status).toBe(409)
    // Rule R12: the refund happened on the first call only.
    expect(await seatsOf(event.id, user.token)).toBe(50)
  })

  it('checks the start time at cancel time, not at booking time', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const created = await book(event.id, user.token, 2)
    expect(created.status).toBe(201)

    await moveEventStart(event.id, inDays(-1))

    const res = await cancel(created.body.id, user.token)

    expect(res.status).toBe(409)
    expect(await seatsOf(event.id, user.token)).toBe(48)
  })

  it('answers 404 for a booking that does not exist', async () => {
    const user = await makeUser()
    const res = await cancel(unknownId(), user.token)

    expect(res.status).toBe(404)
    expect(typeof res.body.message).toBe('string')
  })

  it('answers 404 for a malformed booking id', async () => {
    const user = await makeUser()
    const res = await cancel('not-an-id', user.token)

    expect(res.status).toBe(404)
  })

  it('refunds once when two cancels race', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const created = await book(event.id, user.token, 2)
    expect(await seatsOf(event.id, user.token)).toBe(48)

    const [first, second] = await Promise.all([
      cancel(created.body.id, user.token),
      cancel(created.body.id, user.token),
    ])

    expect([first.status, second.status].sort()).toEqual([200, 409])
    expect(await seatsOf(event.id, user.token)).toBe(50)
  })

  it('supports partial cancellation and keeps remaining tickets confirmed', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { price: 1000, seatsAvailable: 50 })

    const created = await book(event.id, user.token, 5)
    expect(created.status).toBe(201)
    expect(await seatsOf(event.id, user.token)).toBe(45)

    const partial = await cancel(created.body.id, user.token, { tickets: 3 })

    expect(partial.status).toBe(200)
    expect(partial.body).toMatchObject({
      id: created.body.id,
      status: 'confirmed',
      canCancel: true,
      tickets: 2,
      unitPrice: 1000,
      totalPrice: 2000,
    })
    expect(partial.body.cancelledAt).toBeUndefined()
    expect(await seatsOf(event.id, user.token)).toBe(48)

    const remainder = await cancel(created.body.id, user.token, { tickets: 2 })
    expect(remainder.status).toBe(200)
    expect(remainder.body).toMatchObject({
      id: created.body.id,
      status: 'cancelled',
      canCancel: false,
      tickets: 2,
      totalPrice: 2000,
    })
    expect(await seatsOf(event.id, user.token)).toBe(50)
  })

  it.each([0, -1, 1.5, 'two'])(
    'rejects partial cancel tickets=%p with 400 and leaves booking and seats unchanged',
    async (tickets) => {
      const user = await makeUser()
      const admin = await makeUser('admin')
      const event = await makeEvent(admin.token, { seatsAvailable: 50 })

      const created = await book(event.id, user.token, 5)
      const res = await cancel(created.body.id, user.token, { tickets })

      expect(res.status).toBe(400)
      expect(await seatsOf(event.id, user.token)).toBe(45)
    },
  )

  it('rejects cancelling more tickets than remain on the booking with 409', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const created = await book(event.id, user.token, 5)
    const res = await cancel(created.body.id, user.token, { tickets: 6 })

    expect(res.status).toBe(409)
    expect(await seatsOf(event.id, user.token)).toBe(45)
  })

  it('prevents concurrent partial cancels from refunding more than booked', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token, { seatsAvailable: 50 })

    const created = await book(event.id, user.token, 5)

    const [first, second] = await Promise.all([
      cancel(created.body.id, user.token, { tickets: 3 }),
      cancel(created.body.id, user.token, { tickets: 3 }),
    ])

    expect([first.status, second.status].sort()).toEqual([200, 409])
    expect(await seatsOf(event.id, user.token)).toBe(48)
  })
})

describe('DELETE /api/events/:id with bookings', () => {
  it('refuses to delete an event that has a booked seat with 409', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const created = await book(event.id, user.token, 1)
    expect(created.status).toBe(201)

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(admin.token))

    expect(res.status).toBe(409)
    expect(typeof res.body.message).toBe('string')
    expect(await seatsOf(event.id, user.token)).toBe(event.seatsAvailable - 1)
  })

  it('refuses to delete an event whose only booking was cancelled', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const created = await book(event.id, user.token, 1)
    expect((await cancel(created.body.id, user.token)).status).toBe(200)

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(admin.token))

    // D9: any booking blocks deletion, confirmed or cancelled.
    expect(res.status).toBe(409)
  })
})

describe('GET /api/events/:id/bookings', () => {
  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get(`/api/events/${unknownId()}/bookings`)
    expect(res.status).toBe(401)
  })

  it('forbids a normal user with 403', async () => {
    const user = await makeUser()
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const res = await request(app)
      .get(`/api/events/${event.id}/bookings`)
      .set(bearer(user.token))

    expect(res.status).toBe(403)
  })

  it('answers 404 for an event that does not exist or a malformed id', async () => {
    const admin = await makeUser('admin')

    const missing = await request(app)
      .get(`/api/events/${unknownId()}/bookings`)
      .set(bearer(admin.token))
    const malformed = await request(app)
      .get('/api/events/not-an-id/bookings')
      .set(bearer(admin.token))

    expect(missing.status).toBe(404)
    expect(malformed.status).toBe(404)
  })

  it('returns attendee name and booking time for that event only, newest first, without secrets', async () => {
    const admin = await makeUser('admin')
    const alice = await User.create({
      name: 'Alice Verma',
      email: 'alice.roster@example.com',
      passwordHash: await bcrypt.hash('Secret@123', 4),
      role: 'user',
    })
    const bob = await User.create({
      name: 'Bob Nair',
      email: 'bob.roster@example.com',
      passwordHash: await bcrypt.hash('Secret@123', 4),
      role: 'user',
    })

    const targetEvent = await makeEvent(admin.token)
    const otherEvent = await makeEvent(admin.token)

    const t1 = new Date('2026-12-10T10:00:00.000Z')
    const t2 = new Date('2026-12-11T15:30:00.000Z')
    await insertBooking(alice._id.toString(), targetEvent.id, t1)
    await insertBooking(bob._id.toString(), targetEvent.id, t2)
    await insertBooking(alice._id.toString(), otherEvent.id, new Date('2026-12-12T08:00:00.000Z'))

    const res = await request(app)
      .get(`/api/events/${targetEvent.id}/bookings`)
      .set(bearer(admin.token))

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body[0]).toMatchObject({
      attendeeName: 'Bob Nair',
      tickets: 1,
      bookedAt: t2.toISOString(),
      status: 'confirmed',
    })
    expect(res.body[1]).toMatchObject({
      attendeeName: 'Alice Verma',
      tickets: 1,
      bookedAt: t1.toISOString(),
      status: 'confirmed',
    })
    expect(res.body[0].passwordHash).toBeUndefined()
    expect(res.body[0].email).toBeUndefined()
  })

  it('returns an empty list when the event has no bookings', async () => {
    const admin = await makeUser('admin')
    const event = await makeEvent(admin.token)

    const res = await request(app)
      .get(`/api/events/${event.id}/bookings`)
      .set(bearer(admin.token))

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})
