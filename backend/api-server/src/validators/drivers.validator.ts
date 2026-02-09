import Joi from 'joi';

// List drivers query validation
export const listDriversQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().optional(),
  city: Joi.string().optional(),
  state: Joi.string().optional(),
  vehicleId: Joi.string().uuid().optional(),
  licenseType: Joi.string().optional(),
});

// Get available drivers query validation
export const availableDriversQuerySchema = Joi.object({
  city: Joi.string().optional(),
  state: Joi.string().optional(),
  licenseType: Joi.string().optional(),
  vehicleType: Joi.string().optional(),
});
