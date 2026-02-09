import Joi from 'joi';

// Register vehicle validation
export const registerVehicleSchema = Joi.object({
  vehicleNumber: Joi.string()
    .pattern(/^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/)
    .required()
    .messages({
      'string.pattern.base': 'Vehicle number must follow format: XX-00-XX-0000',
    }),
  vehicleType: Joi.string()
    .valid('mini_truck', 'light_truck', 'medium_truck', 'heavy_truck', 'trailer')
    .required(),
  make: Joi.string().required(),
  model: Joi.string().required(),
  year: Joi.number().integer().min(1990).max(new Date().getFullYear() + 1).required(),
  capacity: Joi.object({
    weight: Joi.number().positive().required(),
    volume: Joi.number().positive().optional(),
  }).required(),
  registrationExpiry: Joi.date().iso().required(),
  insuranceExpiry: Joi.date().iso().required(),
  pucExpiry: Joi.date().iso().required(),
  fuelType: Joi.string().valid('diesel', 'petrol', 'cng', 'electric').optional(),
  driverId: Joi.string().uuid().optional(),
});

// Update vehicle validation
export const updateVehicleSchema = Joi.object({
  vehicleNumber: Joi.string().pattern(/^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/).optional(),
  vehicleType: Joi.string()
    .valid('mini_truck', 'light_truck', 'medium_truck', 'heavy_truck', 'trailer')
    .optional(),
  make: Joi.string().optional(),
  model: Joi.string().optional(),
  year: Joi.number().integer().min(1990).max(new Date().getFullYear() + 1).optional(),
  capacity: Joi.object({
    weight: Joi.number().positive().optional(),
    volume: Joi.number().positive().optional(),
  }).optional(),
  registrationExpiry: Joi.date().iso().optional(),
  insuranceExpiry: Joi.date().iso().optional(),
  pucExpiry: Joi.date().iso().optional(),
  fuelType: Joi.string().valid('diesel', 'petrol', 'cng', 'electric').optional(),
  driverId: Joi.string().uuid().allow(null).optional(),
  status: Joi.string().valid('available', 'in_use', 'maintenance', 'inactive').optional(),
});

// Assign driver validation
export const assignDriverToVehicleSchema = Joi.object({
  driverId: Joi.string().uuid().required(),
});

// Update vehicle status validation
export const updateVehicleStatusSchema = Joi.object({
  status: Joi.string().valid('available', 'in_use', 'maintenance', 'inactive').required(),
  reason: Joi.string().max(500).optional(),
  expectedAvailableAt: Joi.date().iso().optional(),
});

// List vehicles query validation
export const listVehiclesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().optional(),
  vehicleType: Joi.string().optional(),
  driverId: Joi.string().uuid().optional(),
  make: Joi.string().optional(),
  expiringInsurance: Joi.boolean().optional(),
  expiringRegistration: Joi.boolean().optional(),
});

// Available vehicles query validation
export const availableVehiclesQuerySchema = Joi.object({
  vehicleType: Joi.string().optional(),
  minCapacity: Joi.number().positive().optional(),
  fuelType: Joi.string().optional(),
});
