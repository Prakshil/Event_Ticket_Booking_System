import mongoose from 'mongoose'
import { env } from './env'

export async function connectToDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  await mongoose.connect(uri)
}

export async function disconnectFromDatabase(): Promise<void> {
  await mongoose.disconnect()
}
