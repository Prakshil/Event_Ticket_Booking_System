import bcrypt from 'bcryptjs'
import { connectToDatabase, disconnectFromDatabase } from '../config/db'
import { Booking } from '../models/Booking'
import { Event, type EventCategory } from '../models/Event'
import { User } from '../models/User'

const BCRYPT_COST = 10

interface DemoUserSeed {
  name: string
  email: string
  password: string
}

interface DemoEventSeed {
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  dateTime: Date
  price: number
  seatsAvailable: number
}

interface DemoBookingSeed {
  userEmail: string
  eventCode: string
  tickets: number
  hoursAgo: number
  status?: 'confirmed' | 'cancelled'
}

const DEMO_USERS: DemoUserSeed[] = [
  { name: 'Aarav Mehta', email: 'aarav@example.com', password: 'Demo@1234' },
  { name: 'Diya Sharma', email: 'diya@example.com', password: 'Demo@1234' },
  { name: 'Kabir Nair', email: 'kabir@example.com', password: 'Demo@1234' },
  { name: 'Meera Iyer', email: 'meera@example.com', password: 'Demo@1234' },
  { name: 'Rohan Kulkarni', email: 'rohan@example.com', password: 'Demo@1234' },
]

const DEMO_EVENTS: DemoEventSeed[] = [
  // Concerts (4)
  {
    eventCode: 'NOVA-2027',
    name: 'Nova Nights World Tour',
    venue: 'Jio World Garden, Mumbai',
    category: 'concert',
    dateTime: new Date('2027-02-14T19:00:00.000Z'),
    price: 2500,
    seatsAvailable: 120,
  },
  {
    eventCode: 'MONSOON-27',
    name: 'Indie Monsoon Acoustic Sessions',
    venue: 'Jayamahal Palace Grounds, Bengaluru',
    category: 'concert',
    dateTime: new Date('2027-03-06T18:30:00.000Z'),
    price: 1200,
    seatsAvailable: 75,
  },
  {
    eventCode: 'SYMPHONY-27',
    name: 'Deccan Philharmonic Evening',
    venue: 'NCPA Tata Theatre, Mumbai',
    category: 'concert',
    dateTime: new Date('2027-04-18T19:30:00.000Z'),
    price: 3200,
    seatsAvailable: 4,
  },
  {
    eventCode: 'PULSE-2027',
    name: 'Midnight Electronic Showcase',
    venue: 'Hitex Exhibition Arena, Hyderabad',
    category: 'concert',
    dateTime: new Date('2027-05-08T20:00:00.000Z'),
    price: 1800,
    seatsAvailable: 0,
  },

  // Conferences (4)
  {
    eventCode: 'DEVCON-2027',
    name: 'Cloud & Distributed Systems Summit',
    venue: 'BIEC Hall 3, Bengaluru',
    category: 'conference',
    dateTime: new Date('2027-02-22T09:30:00.000Z'),
    price: 4500,
    seatsAvailable: 200,
  },
  {
    eventCode: 'CRAFT-2027',
    name: 'Software Craft & TDD Symposium',
    venue: 'JW Marriott Convention Centre, Pune',
    category: 'conference',
    dateTime: new Date('2027-03-19T10:00:00.000Z'),
    price: 2800,
    seatsAvailable: 90,
  },
  {
    eventCode: 'FOSS-2027',
    name: 'Open Source India Meetup',
    venue: 'IIT Madras Research Park, Chennai',
    category: 'conference',
    dateTime: new Date('2027-04-10T09:00:00.000Z'),
    price: 0,
    seatsAvailable: 150,
  },
  {
    eventCode: 'DESIGN-2027',
    name: 'Product & Typography Forum',
    venue: 'India Habitat Centre, New Delhi',
    category: 'conference',
    dateTime: new Date('2027-05-21T10:30:00.000Z'),
    price: 1950,
    seatsAvailable: 60,
  },

  // Sports (4)
  {
    eventCode: 'T20-FINAL-27',
    name: 'Premier T20 Qualifier Night',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    category: 'sports',
    dateTime: new Date('2027-03-12T19:30:00.000Z'),
    price: 1500,
    seatsAvailable: 250,
  },
  {
    eventCode: 'DERBY-2027',
    name: 'Western Coast Football Derby',
    venue: 'Mumbai Football Arena, Andheri',
    category: 'sports',
    dateTime: new Date('2027-03-28T19:00:00.000Z'),
    price: 850,
    seatsAvailable: 110,
  },
  {
    eventCode: 'PRO-SMASH-27',
    name: 'All-India Badminton Open Finals',
    venue: 'Gachibowli Indoor Stadium, Hyderabad',
    category: 'sports',
    dateTime: new Date('2027-04-24T17:00:00.000Z'),
    price: 1100,
    seatsAvailable: 65,
  },
  {
    eventCode: 'MARATHON-27',
    name: 'Coastal Half Marathon Expo & Pass',
    venue: 'Marine Drive Promenade, Mumbai',
    category: 'sports',
    dateTime: new Date('2027-05-02T05:30:00.000Z'),
    price: 700,
    seatsAvailable: 300,
  },

  // Theatre (4)
  {
    eventCode: 'MACBETH-27',
    name: 'Macbeth: Contemporary Stage Revival',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    dateTime: new Date('2027-02-27T18:00:00.000Z'),
    price: 900,
    seatsAvailable: 42,
  },
  {
    eventCode: 'MUGHAL-2027',
    name: 'Grand Musical: Courtyard Chronicles',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'theatre',
    dateTime: new Date('2027-04-03T19:00:00.000Z'),
    price: 2200,
    seatsAvailable: 85,
  },
  {
    eventCode: 'SATIRE-2027',
    name: 'The Government Inspector (Hindi)',
    venue: 'Ranga Shankara, Bengaluru',
    category: 'theatre',
    dateTime: new Date('2027-04-30T19:30:00.000Z'),
    price: 550,
    seatsAvailable: 48,
  },
  {
    eventCode: 'TAGORE-2027',
    name: 'Chandalika Dance Drama',
    venue: 'Academy of Fine Arts, Kolkata',
    category: 'theatre',
    dateTime: new Date('2027-05-16T18:30:00.000Z'),
    price: 650,
    seatsAvailable: 70,
  },
]

const DEMO_BOOKINGS: DemoBookingSeed[] = [
  { userEmail: 'aarav@example.com', eventCode: 'NOVA-2027', tickets: 5, hoursAgo: 48 },
  { userEmail: 'diya@example.com', eventCode: 'NOVA-2027', tickets: 2, hoursAgo: 26 },
  { userEmail: 'kabir@example.com', eventCode: 'NOVA-2027', tickets: 3, hoursAgo: 12 },
  { userEmail: 'meera@example.com', eventCode: 'DEVCON-2027', tickets: 2, hoursAgo: 36 },
  { userEmail: 'rohan@example.com', eventCode: 'DEVCON-2027', tickets: 4, hoursAgo: 18 },
  { userEmail: 'aarav@example.com', eventCode: 'T20-FINAL-27', tickets: 4, hoursAgo: 10 },
  { userEmail: 'diya@example.com', eventCode: 'MACBETH-27', tickets: 2, hoursAgo: 8 },
  { userEmail: 'kabir@example.com', eventCode: 'CRAFT-2027', tickets: 1, hoursAgo: 5, status: 'cancelled' },
  { userEmail: 'meera@example.com', eventCode: 'SYMPHONY-27', tickets: 2, hoursAgo: 3 },
  { userEmail: 'rohan@example.com', eventCode: 'MUGHAL-2027', tickets: 3, hoursAgo: 2 },
]

async function seedDemo(): Promise<void> {
  await connectToDatabase()

  try {
    const usersByEmail = new Map<string, string>()

    for (const demoUser of DEMO_USERS) {
      const email = demoUser.email.trim().toLowerCase()
      const passwordHash = await bcrypt.hash(demoUser.password, BCRYPT_COST)
      const user = await User.findOneAndUpdate(
        { email },
        { $set: { name: demoUser.name, email, passwordHash, role: 'user' } },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
      )
      usersByEmail.set(email, user._id.toString())
    }

    const eventsByCode = new Map<string, { id: string; price: number }>()

    for (const demoEvent of DEMO_EVENTS) {
      const event = await Event.findOneAndUpdate(
        { eventCode: demoEvent.eventCode },
        {
          $setOnInsert: {
            eventCode: demoEvent.eventCode,
            name: demoEvent.name,
            venue: demoEvent.venue,
            category: demoEvent.category,
            dateTime: demoEvent.dateTime,
            price: demoEvent.price,
            seatsAvailable: demoEvent.seatsAvailable,
          },
        },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
      )
      eventsByCode.set(demoEvent.eventCode, { id: event._id.toString(), price: event.price })
    }

    let insertedBookings = 0

    for (const seed of DEMO_BOOKINGS) {
      const userId = usersByEmail.get(seed.userEmail.toLowerCase())
      const event = eventsByCode.get(seed.eventCode)
      if (!userId || !event) continue

      const exists = await Booking.exists({ userId, eventId: event.id })
      if (exists) continue

      const status = seed.status ?? 'confirmed'
      const bookedAt = new Date(Date.now() - seed.hoursAgo * 60 * 60 * 1000)

      if (status === 'confirmed') {
        const updatedEvent = await Event.findOneAndUpdate(
          { _id: event.id, seatsAvailable: { $gte: seed.tickets } },
          { $inc: { seatsAvailable: -seed.tickets } },
          { returnDocument: 'after' },
        )
        if (!updatedEvent) continue
      }

      await Booking.create({
        userId,
        eventId: event.id,
        tickets: seed.tickets,
        unitPrice: event.price,
        totalPrice: event.price * seed.tickets,
        bookedAt,
        status,
        ...(status === 'cancelled' ? { cancelledAt: new Date(bookedAt.getTime() + 30 * 60 * 1000) } : {}),
      })
      insertedBookings += 1
    }

    console.log(
      `Demo seed ready: ${DEMO_USERS.length} users, ${DEMO_EVENTS.length} events, ${insertedBookings} new bookings inserted.`,
    )
  } finally {
    await disconnectFromDatabase()
  }
}

seedDemo().catch((error: unknown) => {
  console.error('Failed to seed demo data:', error)
  process.exitCode = 1
})
