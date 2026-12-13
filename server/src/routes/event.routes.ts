import { Router } from 'express'
import * as bookingController from '../controllers/booking.controller'
import * as eventController from '../controllers/event.controller'
import { requireAuth } from '../middleware/auth'
import { requireAdmin } from '../middleware/requireAdmin'

export const eventRouter = Router()

// Every event route is protected: a visitor cannot even browse (D1).
eventRouter.use(requireAuth)

eventRouter.get('/', eventController.list)

// Registered before /:id on purpose. Reversed, "search" would be read as an id.
eventRouter.get('/search', eventController.search)

eventRouter.get('/:id', eventController.getById)

// Booking is the one write a normal user may perform, so no requireAdmin here.
eventRouter.post('/:id/book', bookingController.book)

eventRouter.post('/', requireAdmin, eventController.create)
eventRouter.put('/:id', requireAdmin, eventController.update)
eventRouter.delete('/:id', requireAdmin, eventController.remove)
eventRouter.post('/:id/add-seats', requireAdmin, eventController.addSeats)
eventRouter.get('/:id/bookings', requireAdmin, bookingController.listForEvent)
