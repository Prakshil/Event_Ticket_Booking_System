import type { Request, Response } from 'express'
import { login as loginUser, register as registerUser } from '../services/auth.service'
import { loginSchema, registerSchema } from '../validators/auth.validator'

/**
 * Controllers only translate HTTP to a service call. Validation throws a ZodError,
 * which the error handler turns into the API's single 400 shape.
 */
export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body)
  const result = await registerUser(input)
  res.status(201).json(result)
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body)
  const result = await loginUser(input)
  res.status(200).json(result)
}
