import type { NextFunction, Request, Response } from 'express';

export function createDatabaseMiddleware(connect: () => Promise<void>) {
  return async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await connect();
      next();
    } catch {
      res.status(503).json({ success: false, message: 'Database is unavailable.' });
    }
  };
}
