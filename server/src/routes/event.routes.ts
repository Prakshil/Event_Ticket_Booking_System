import { Router } from 'express'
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

eventRouter.post('/', requireAdmin, eventController.create)
eventRouter.put('/:id', requireAdmin, eventController.update)
eventRouter.delete('/:id', requireAdmin, eventController.remove)
eventRouter.post('/:id/add-seats', requireAdmin, eventController.addSeats)
