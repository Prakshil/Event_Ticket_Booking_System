import { config } from 'dotenv'
import mongoose from 'mongoose'

config({ quiet: true })

const uri = process.env.MONGODB_URI_TEST

// No in-memory fallback on purpose: a test that passes against a different database
// than the one the app will meet in production proves very little.
if (!uri || uri.trim() === '') {
  throw new Error(
    'MONGODB_URI_TEST is not set. Point it at a real MongoDB database before running the suite.',
  )
}

beforeAll(async () => {
  await mongoose.connect(uri)
}, 30_000)

// Every test starts from an empty database, so tests cannot depend on each other's leftovers.
afterEach(async () => {
  const db = mongoose.connection.db
  if (!db) return

  const collections = await db.collections()
  await Promise.all(collections.map((collection) => collection.deleteMany({})))
})

afterAll(async () => {
  await mongoose.disconnect()
})
