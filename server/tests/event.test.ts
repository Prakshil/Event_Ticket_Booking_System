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

/** Creates the account directly: these tests are about events, not about registration. */
async function makeUser(role: 'user' | 'admin' = 'user') {
  userCounter += 1
  const user = await User.create({
    name: role === 'admin' ? 'Ada Admin' : 'Uma User',
    email: `${role}.${userCounter}@example.com`,
    passwordHash: await bcrypt.hash('Secret@123', 4),
    role,
  })

  const token = jwt.sign({ sub: user._id.toString(), role }, JWT_SECRET, { expiresIn: '1h' })
  return { id: user._id.toString(), role, token }
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` })
const unknownId = () => new mongoose.Types.ObjectId().toString()

let eventCounter = 0

interface EventSeed {
  eventCode?: string
  name?: string
  venue?: string
  category?: string
  dateTime?: Date
  price?: number
  seatsAvailable?: number
}

/**
 * Seeded through the collection on purpose: the API must refuse a past dateTime, so a
 * past event can only be created by going around it. Everything else uses the API.
 */
async function seedEvent(overrides: EventSeed = {}) {
  eventCounter += 1
  const doc = {
    eventCode: `SEED-${eventCounter}`,
    name: 'Nova Nights',
    venue: 'Mumbai Arena',
    category: 'concert',
    dateTime: inDays(30),
    price: 2500,
    seatsAvailable: 50,
    ...overrides,
  }

  const { insertedId } = await mongoose.connection.collection('events').insertOne({ ...doc })
  return { ...doc, id: insertedId.toString() }
}

const newEvent = () => ({
  eventCode: 'NOVA-2026',
  name: 'Nova Nights',
  venue: 'Mumbai Arena',
  category: 'concert',
  dateTime: inDays(60).toISOString(),
  price: 2500,
  seatsAvailable: 50,
})

const codes = (body: Array<{ eventCode: string }>) => body.map((event) => event.eventCode)

describe('event endpoints require a token', () => {
  it('rejects listing without one', async () => {
    const res = await request(app).get('/api/events')
    expect(res.status).toBe(401)
  })

  it('rejects search without one', async () => {
    const res = await request(app).get('/api/events/search')
    expect(res.status).toBe(401)
  })

  it('rejects a detail request without one', async () => {
    const res = await request(app).get(`/api/events/${unknownId()}`)
    expect(res.status).toBe(401)
  })

  it('rejects a create request without one', async () => {
    const res = await request(app).post('/api/events').send(newEvent())
    expect(res.status).toBe(401)
  })
})

describe('event writes are admin only', () => {
  it('forbids a normal user from creating an event', async () => {
    const user = await makeUser()
    const res = await request(app).post('/api/events').set(bearer(user.token)).send(newEvent())
    expect(res.status).toBe(403)
  })

  it('forbids a normal user from updating an event', async () => {
    const user = await makeUser()
    const res = await request(app)
      .put(`/api/events/${unknownId()}`)
      .set(bearer(user.token))
      .send({ name: 'Renamed' })
    expect(res.status).toBe(403)
  })

  it('forbids a normal user from deleting an event', async () => {
    const user = await makeUser()
    const res = await request(app).delete(`/api/events/${unknownId()}`).set(bearer(user.token))
    expect(res.status).toBe(403)
  })

  it('forbids a normal user from adding seats', async () => {
    const user = await makeUser()
    const res = await request(app)
      .post(`/api/events/${unknownId()}/add-seats`)
      .set(bearer(user.token))
      .send({ seats: 10 })
    expect(res.status).toBe(403)
  })
})

describe('POST /api/events', () => {
  it('creates an event and returns the documented shape', async () => {
    const admin = await makeUser('admin')
    const body = newEvent()
    const res = await request(app).post('/api/events').set(bearer(admin.token)).send(body)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      eventCode: 'NOVA-2026',
      name: 'Nova Nights',
      venue: 'Mumbai Arena',
      category: 'concert',
      price: 2500,
      seatsAvailable: 50,
      soldOut: false,
    })
    expect(typeof res.body.id).toBe('string')
    expect(new Date(res.body.dateTime).toISOString()).toBe(new Date(body.dateTime).toISOString())
    // The API exposes `id`; leaking the Mongo name `_id` would break the contract.
    expect(res.body).not.toHaveProperty('_id')
  })

  it('rejects a duplicate eventCode with 409', async () => {
    const admin = await makeUser('admin')
    await request(app).post('/api/events').set(bearer(admin.token)).send(newEvent())

    const res = await request(app).post('/api/events').set(bearer(admin.token)).send(newEvent())

    expect(res.status).toBe(409)
    expect(typeof res.body.message).toBe('string')
  })

  it('rejects a duplicate eventCode that differs only in case with 409', async () => {
    const admin = await makeUser('admin')
    await request(app).post('/api/events').set(bearer(admin.token)).send(newEvent())

    const res = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send({ ...newEvent(), eventCode: 'nova-2026' })

    expect(res.status).toBe(409)
  })
})

describe('GET /api/events', () => {
  it('returns upcoming events only, soonest first', async () => {
    const user = await makeUser()
    await seedEvent({ eventCode: 'PAST-1', dateTime: inDays(-1) })
    await seedEvent({ eventCode: 'LATER-1', dateTime: inDays(40) })
    await seedEvent({ eventCode: 'SOONER-1', dateTime: inDays(5) })

    const res = await request(app).get('/api/events').set(bearer(user.token))

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['SOONER-1', 'LATER-1'])
  })

  it('lists a sold-out event with soldOut true instead of hiding it', async () => {
    const user = await makeUser()
    await seedEvent({ eventCode: 'GONE-1', seatsAvailable: 0 })

    const res = await request(app).get('/api/events').set(bearer(user.token))

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0]).toMatchObject({ eventCode: 'GONE-1', seatsAvailable: 0, soldOut: true })
  })
})

describe('GET /api/events/search', () => {
  let token: string

  const search = (query: string) =>
    request(app).get(`/api/events/search${query}`).set(bearer(token))

  beforeEach(async () => {
    const user = await makeUser()
    token = user.token

    await seedEvent({
      eventCode: 'NOVA-1',
      name: 'Nova Nights',
      venue: 'Mumbai Arena',
      category: 'concert',
      dateTime: inDays(10),
      price: 2500,
    })
    await seedEvent({
      eventCode: 'DATA-1',
      name: 'Data Summit',
      venue: 'Bengaluru Convention Centre',
      category: 'conference',
      dateTime: inDays(20),
      price: 5000,
    })
    await seedEvent({
      eventCode: 'DERBY-1',
      name: 'Mumbai Derby',
      venue: 'Mumbai Stadium',
      category: 'sports',
      dateTime: inDays(30),
      price: 800,
    })
    await seedEvent({
      eventCode: 'PAST-1',
      name: 'Nova Past',
      venue: 'Mumbai Arena',
      category: 'theatre',
      dateTime: inDays(-5),
      price: 1200,
    })
  })

  it('is reachable instead of being swallowed by the /:id route', async () => {
    const res = await search('')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('filters by name, partially and case-insensitively', async () => {
    const res = await search('?name=derb')

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['DERBY-1'])
  })

  it('filters by venue, partially and case-insensitively', async () => {
    const res = await search('?venue=MUMBAI')

    expect(res.status).toBe(200)
    // The past event also sits in Mumbai Arena and must stay hidden.
    expect(codes(res.body)).toEqual(['NOVA-1', 'DERBY-1'])
  })

  it('filters by category', async () => {
    const res = await search('?category=sports')

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['DERBY-1'])
  })

  it('filters by an inclusive price range in whole rupees', async () => {
    const res = await search('?priceMin=1000&priceMax=2500')

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['NOVA-1'])
  })

  it('filters by a date window', async () => {
    const from = encodeURIComponent(inDays(15).toISOString())
    const to = encodeURIComponent(inDays(25).toISOString())

    const res = await search(`?dateFrom=${from}&dateTo=${to}`)

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['DATA-1'])
  })

  it('combines filters', async () => {
    const res = await search('?name=mumbai&category=sports&priceMax=900')

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['DERBY-1'])
  })

  it('treats regex characters in the search text literally', async () => {
    await seedEvent({ eventCode: 'PAREN-1', name: 'Nova (Live)' })

    // Unescaped, "(" is an invalid regex and would turn into a 500.
    const res = await search(`?name=${encodeURIComponent('(')}`)

    expect(res.status).toBe(200)
    expect(codes(res.body)).toEqual(['PAREN-1'])
  })

  it('returns an empty list when nothing matches', async () => {
    const res = await search('?name=nothing-matches-this')

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('GET /api/events/:id', () => {
  it('returns one event', async () => {
    const user = await makeUser()
    const seeded = await seedEvent()

    const res = await request(app).get(`/api/events/${seeded.id}`).set(bearer(user.token))

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: seeded.id, eventCode: seeded.eventCode })
  })

  it('answers 404 for an id that does not exist', async () => {
    const user = await makeUser()
    const res = await request(app).get(`/api/events/${unknownId()}`).set(bearer(user.token))

    expect(res.status).toBe(404)
    expect(typeof res.body.message).toBe('string')
  })

  it('answers 404 for a malformed id', async () => {
    const user = await makeUser()
    const res = await request(app).get('/api/events/not-an-id').set(bearer(user.token))

    expect(res.status).toBe(404)
  })
})

describe('PUT /api/events/:id', () => {
  it('updates only the supplied fields', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent()

    const res = await request(app)
      .put(`/api/events/${seeded.id}`)
      .set(bearer(admin.token))
      .send({ name: 'Renamed Night' })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id: seeded.id,
      name: 'Renamed Night',
      venue: 'Mumbai Arena',
      price: 2500,
    })
  })

  it('does not change seats, because add-seats owns that', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent({ seatsAvailable: 50 })

    const res = await request(app)
      .put(`/api/events/${seeded.id}`)
      .set(bearer(admin.token))
      .send({ name: 'Renamed Night', seatsAvailable: 999 })

    expect(res.status).toBe(200)
    expect(res.body.seatsAvailable).toBe(50)
  })

  it('rejects a past dateTime with 400', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent()

    const res = await request(app)
      .put(`/api/events/${seeded.id}`)
      .set(bearer(admin.token))
      .send({ dateTime: inDays(-1).toISOString() })

    expect(res.status).toBe(400)
  })

  it('rejects a duplicate eventCode with 409', async () => {
    const admin = await makeUser('admin')
    await seedEvent({ eventCode: 'TAKEN-1' })
    const other = await seedEvent({ eventCode: 'OTHER-1' })

    const res = await request(app)
      .put(`/api/events/${other.id}`)
      .set(bearer(admin.token))
      .send({ eventCode: 'TAKEN-1' })

    expect(res.status).toBe(409)
    expect(typeof res.body.message).toBe('string')
  })

  it('answers 404 for an id that does not exist', async () => {
    const admin = await makeUser('admin')
    const res = await request(app)
      .put(`/api/events/${unknownId()}`)
      .set(bearer(admin.token))
      .send({ name: 'Renamed' })

    expect(res.status).toBe(404)
  })

  it('answers 404 for a malformed id', async () => {
    const admin = await makeUser('admin')
    const res = await request(app)
      .put('/api/events/not-an-id')
      .set(bearer(admin.token))
      .send({ name: 'Renamed' })

    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/events/:id', () => {
  it('deletes an event as admin', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent()

    const res = await request(app).delete(`/api/events/${seeded.id}`).set(bearer(admin.token))

    expect(res.status).toBe(204)
    const remaining = await mongoose.connection
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(seeded.id) })
    expect(remaining).toBeNull()
  })

  it('answers 404 for an id that does not exist', async () => {
    const admin = await makeUser('admin')
    const res = await request(app).delete(`/api/events/${unknownId()}`).set(bearer(admin.token))

    expect(res.status).toBe(404)
  })

  it('answers 404 for a malformed id', async () => {
    const admin = await makeUser('admin')
    const res = await request(app).delete('/api/events/not-an-id').set(bearer(admin.token))

    expect(res.status).toBe(404)
  })
})

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats and returns the updated event', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent({ seatsAvailable: 10 })

    const res = await request(app)
      .post(`/api/events/${seeded.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 50 })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: seeded.id, seatsAvailable: 60, soldOut: false })
  })

  it.each([0, -5, 1.5, 'ten'])(
    'rejects seats=%p with 400 and leaves the count unchanged',
    async (seats) => {
      const admin = await makeUser('admin')
      const seeded = await seedEvent({ seatsAvailable: 10 })

      const res = await request(app)
        .post(`/api/events/${seeded.id}/add-seats`)
        .set(bearer(admin.token))
        .send({ seats })

      expect(res.status).toBe(400)
      const after = await request(app)
        .get(`/api/events/${seeded.id}`)
        .set(bearer(admin.token))
      expect(after.body.seatsAvailable).toBe(10)
    },
  )

  it('rejects adding seats to an event that already started with 409', async () => {
    const admin = await makeUser('admin')
    const seeded = await seedEvent({ dateTime: inDays(-2) })

    const res = await request(app)
      .post(`/api/events/${seeded.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 10 })

    expect(res.status).toBe(409)
  })

  it('answers 404 for an event that does not exist', async () => {
    const admin = await makeUser('admin')
    const res = await request(app)
      .post(`/api/events/${unknownId()}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 10 })

    expect(res.status).toBe(404)
  })

  it('answers 404 for a malformed id', async () => {
    const admin = await makeUser('admin')
    const res = await request(app)
      .post('/api/events/not-an-id/add-seats')
      .set(bearer(admin.token))
      .send({ seats: 10 })

    expect(res.status).toBe(404)
  })
})

describe('event input validation', () => {
  const create = async (body: object) => {
    const admin = await makeUser('admin')
    return request(app).post('/api/events').set(bearer(admin.token)).send(body)
  }

  it('rejects an event that starts in the past with 400', async () => {
    const res = await create({ ...newEvent(), dateTime: inDays(-1).toISOString() })

    expect(res.status).toBe(400)
    expect(typeof res.body.message).toBe('string')
  })

  it('rejects a missing required field with 400', async () => {
    const { venue: _venue, ...withoutVenue } = newEvent()
    const res = await create(withoutVenue)

    expect(res.status).toBe(400)
  })

  it('rejects a price that is not a whole number of rupees with 400', async () => {
    const res = await create({ ...newEvent(), price: 2499.5 })

    expect(res.status).toBe(400)
  })

  it('rejects a negative price with 400', async () => {
    const res = await create({ ...newEvent(), price: -1 })

    expect(res.status).toBe(400)
  })

  it('rejects an unknown category with 400', async () => {
    const res = await create({ ...newEvent(), category: 'opera' })

    expect(res.status).toBe(400)
  })

  it('rejects an event code that cannot be stored with 400', async () => {
    const res = await create({ ...newEvent(), eventCode: 'NO' })

    expect(res.status).toBe(400)
  })

  it('rejects a non-numeric price filter with 400', async () => {
    const user = await makeUser()
    const res = await request(app)
      .get('/api/events/search?priceMin=cheap')
      .set(bearer(user.token))

    expect(res.status).toBe(400)
  })
})
