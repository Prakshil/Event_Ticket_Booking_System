import { Router } from 'express'
import * as bookingController from '../controllers/booking.controller'
import { requireAuth } from '../middleware/auth'

export const bookingRouter = Router()

// Every booking route is the caller's own data, so a token is mandatory (D1).
bookingRouter.use(requireAuth)

bookingRouter.get('/me', bookingController.mine)
bookingRouter.post('/:id/cancel', bookingController.cancel)
