import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ApiError } from './error.helper';

export { ApiError };

// Wraps an async route handler so rejected promises reach the error handler
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// Global error handler — must keep all 4 params for Express to recognize it
export const errorHandler = (err: any, req: Request, res: Response, _next: NextFunction) => {
  console.error('[error]', err?.message ?? err);

  // Mongoose validation errors
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      details: Object.values(err.errors).map((e: any) => e.message),
    });
  }

  // Duplicate key (e.g. duplicate email/slug/sku)
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate value',
      details: err.keyValue,
    });
  }

  // Mongoose invalid ObjectId
  if (err?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier' });
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  res.status(500).json({ success: false, message: 'Internal Server Error' });
};

export default errorHandler;