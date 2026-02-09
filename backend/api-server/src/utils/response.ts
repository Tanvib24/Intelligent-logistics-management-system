import { Response } from 'express';
import { ApiResponse } from '../types';

// Success response helper
export const successResponse = <T>(
  res: Response,
  data: T,
  events: string[] = [],
  statusCode: number = 200
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    events,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

// Error response helper
export const errorResponse = (
  res: Response,
  code: string,
  message: string,
  statusCode: number = 500,
  details?: any
): Response => {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

// Common error responses
export const badRequestError = (res: Response, message: string, details?: any) =>
  errorResponse(res, 'BAD_REQUEST', message, 400, details);

export const unauthorizedError = (res: Response, message: string = 'Unauthorized') =>
  errorResponse(res, 'UNAUTHORIZED', message, 401);

export const forbiddenError = (res: Response, message: string = 'Forbidden') =>
  errorResponse(res, 'FORBIDDEN', message, 403);

export const notFoundError = (res: Response, message: string) =>
  errorResponse(res, 'NOT_FOUND', message, 404);

export const conflictError = (res: Response, message: string, details?: any) =>
  errorResponse(res, 'CONFLICT', message, 409, details);

export const internalError = (res: Response, message: string = 'Internal server error') =>
  errorResponse(res, 'INTERNAL_ERROR', message, 500);
