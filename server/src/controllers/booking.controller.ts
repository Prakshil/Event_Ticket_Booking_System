import type { Request, Response } from 'express'
import * as bookingService from '../services/booking.service'
import { bookTicketsSchema, cancelBookingSchema } from '../validators/booking.validator'

/** Controllers validate, call one service and shape the response. No rules, no Mongoose. */
export async function book(req: Request, res: Response): Promise<void> {
  const input = bookTicketsSchema.parse(req.body)
  // requireAuth runs before this handler, so `user` is always set here.
  res.status(201).json(await bookingService.bookEvent(req.params.id, input, req.user!.id))
}

export async function mine(req: Request, res: Response): Promise<void> {
  res.status(200).json(await bookingService.listMyBookings(req.user!.id))
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const input = cancelBookingSchema.parse(req.body ?? {})
  res
    .status(200)
    .json(await bookingService.cancelBooking(req.params.id, req.user!.id, input.tickets))
}

export async function listForEvent(req: Request, res: Response): Promise<void> {
  res.status(200).json(await bookingService.listEventBookings(req.params.id))
}
