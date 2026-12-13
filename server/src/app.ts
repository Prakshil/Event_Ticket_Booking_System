import express from 'express'
import { errorHandler } from './middleware/errorHandler'
import { authRouter } from './routes/auth.routes'

// The app is exported without listening so tests can drive it directly.
export const app = express()

app.use(express.json())

app.use('/api/auth', authRouter)

// Same error shape for unknown paths; Express's default HTML 404 would break the contract.
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

// Must stay last: Express recognises it as the error handler by its four arguments.
app.use(errorHandler)
