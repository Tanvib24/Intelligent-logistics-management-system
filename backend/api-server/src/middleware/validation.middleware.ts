import { Request, Response, NextFunction } from 'express';
import { Schema } from 'joi';
import { badRequestError } from '../utils/response';

// Validate request body against Joi schema
export const validateBody = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    
    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      badRequestError(res, 'Validation failed', details);
      return;
    }
    
    // Replace body with validated value
    req.body = value;
    next();
  };
};

// Validate query parameters
export const validateQuery = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });
    
    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      badRequestError(res, 'Validation failed', details);
      return;
    }
    
    req.query = value;
    next();
  };
};
