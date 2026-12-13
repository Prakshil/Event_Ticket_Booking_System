import type { Request, Response } from 'express'
import * as eventService from '../services/event.service'
import {
  addSeatsSchema,
  createEventSchema,
  eventSearchSchema,
  updateEventSchema,
} from '../validators/event.validator'

/** Controllers validate, call one service and shape the response. No rules, no Mongoose. */
export async function create(req: Request, res: Response): Promise<void> {
  const input = createEventSchema.parse(req.body)
  res.status(201).json(await eventService.createEvent(input))
}

export async function list(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await eventService.listEvents())
}

export async function search(req: Request, res: Response): Promise<void> {
  const query = eventSearchSchema.parse(req.query)
  res.status(200).json(await eventService.searchEvents(query))
}

export async function getById(req: Request, res: Response): Promise<void> {
  res.status(200).json(await eventService.getEvent(req.params.id))
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = updateEventSchema.parse(req.body)
  res.status(200).json(await eventService.updateEvent(req.params.id, input))
}

export async function remove(req: Request, res: Response): Promise<void> {
  await eventService.deleteEvent(req.params.id)
  res.status(204).end()
}

export async function addSeats(req: Request, res: Response): Promise<void> {
  const input = addSeatsSchema.parse(req.body)
  res.status(200).json(await eventService.addSeats(req.params.id, input))
}
