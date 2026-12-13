import type { NextFunction, Request, Response } from 'express'

/**
 * Runs after requireAuth, so a missing token has already become a 401. Anything that
 * gets here is authenticated but not an admin, which is a 403 by the guard precedence.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Only an admin can perform this action' })
    return
  }

  next()
}
