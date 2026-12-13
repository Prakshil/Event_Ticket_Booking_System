import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { env } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import { authRouter } from './routes/auth.routes'
import { bookingRouter } from './routes/booking.routes'
import { eventRouter } from './routes/event.routes'

// The app is exported without listening so tests can drive it directly.
export const app = express()

// Security headers, which also removes the `X-Powered-By: Express` banner.
app.use(helmet())

// Only the SPA may call the API from a browser (D11). No cookies are used, so no
// credentials mode is needed: the token travels in the Authorization header.
app.use(cors({ origin: env.CLIENT_ORIGIN }))

// Guessing a password is a numbers game; this makes it a slow one. The suite fires
// dozens of auth calls from one IP, so the limiter stands down under NODE_ENV=test.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { message: 'Too many attempts. Please try again later.' },
})

app.use(express.json())

app.use('/api/auth', authLimiter, authRouter)
app.use('/api/events', eventRouter)
app.use('/api/bookings', bookingRouter)

// Same error shape for unknown paths; Express's default HTML 404 would break the contract.
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

// Must stay last: Express recognises it as the error handler by its four arguments.
app.use(errorHandler)
