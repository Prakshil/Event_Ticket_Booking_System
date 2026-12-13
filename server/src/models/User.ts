import { model, Schema, type HydratedDocument } from 'mongoose'

export type Role = 'user' | 'admin'

export interface UserAttrs {
  name: string
  email: string
  passwordHash: string
  role: Role
}

const userSchema = new Schema<UserAttrs>(
  {
    name: { type: String, required: true, trim: true },
    // Lowercase + unique makes the database, not the service, the final word on duplicates.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps the hash out of every query result unless a caller asks for it by name.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
  },
  { timestamps: true },
)

export type UserDoc = HydratedDocument<UserAttrs>

/** The only user shape the API ever returns. */
export interface PublicUser {
  id: string
  name: string
  email: string
  role: Role
}

/**
 * Mapping instead of deleting fields from the document: a whitelist cannot leak a
 * field that someone adds to the schema later.
 */
export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

export const User = model<UserAttrs>('User', userSchema)
