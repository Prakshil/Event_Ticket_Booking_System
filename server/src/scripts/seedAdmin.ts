import bcrypt from 'bcryptjs'
import { connectToDatabase, disconnectFromDatabase } from '../config/db'
import { env } from '../config/env'
import { User } from '../models/User'

const BCRYPT_COST = 10

/**
 * Creates or refreshes the single admin account from ADMIN_* env.
 * Idempotent on purpose: running it twice is safe, so it can be part of any deploy.
 */
async function seedAdmin(): Promise<void> {
  await connectToDatabase()

  try {
    const email = env.ADMIN_EMAIL.trim().toLowerCase()
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, BCRYPT_COST)

    const admin = await User.findOneAndUpdate(
      { email },
      { $set: { name: env.ADMIN_NAME, email, passwordHash, role: 'admin' } },
      // Mongoose 9 replaced the `new` flag with returnDocument.
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    )

    console.log(`Admin ready: ${admin.email}`)
  } finally {
    await disconnectFromDatabase()
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Failed to seed the admin:', error)
  process.exitCode = 1
})
