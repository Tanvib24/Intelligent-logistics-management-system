import Joi from 'joi';

// Address schema
const addressSchema = Joi.object({
  street: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  pincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'Pincode must be 6 digits',
  }),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
});

// Shipment item schema
const shipmentItemSchema = Joi.object({
  productName: Joi.string().required(),
  quantity: Joi.number().positive().required(),
  unit: Joi.string().required(),
});

// Create shipment validation
export const createShipmentSchema = Joi.object({
  msmeId: Joi.string().uuid().required(),
  warehouseId: Joi.string().uuid().required(),
  buyerMsmeId: Joi.string().uuid().required(),
  deliveryAddress: addressSchema.required(),
  items: Joi.array().items(shipmentItemSchema).min(1).required(),
  priority: Joi.string().valid('low', 'normal', 'high', 'urgent').default('normal'),
  notes: Joi.string().max(500).allow('').optional(),
});

// Assign driver validation
export const assignDriverSchema = Joi.object({
  driverId: Joi.string().uuid().required(),
  vehicleId: Joi.string().uuid().required(),
  estimatedDeliveryDate: Joi.date().iso().optional(),
});

// Assign route validation
export const assignRouteSchema = Joi.object({
  routeWaypoints: Joi.array().items(
    Joi.object({
      latitude: Joi.number().min(-90).max(90).required(),
      longitude: Joi.number().min(-180).max(180).required(),
      sequenceNumber: Joi.number().integer().positive().required(),
      description: Joi.string().optional(),
    })
  ).min(2).required(),
  estimatedDistance: Joi.number().positive().optional(),
  estimatedDuration: Joi.number().positive().optional(),
});

// Update location validation
export const updateLocationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  timestamp: Joi.date().iso().required(),
  speed: Joi.number().min(0).optional(),
  heading: Joi.number().min(0).max(360).optional(),
});

// Report exception validation
export const reportExceptionSchema = Joi.object({
  exceptionType: Joi.string()
    .valid('delay', 'accident', 'breakdown', 'weather', 'road_closure', 'other')
    .required(),
  description: Joi.string().max(1000).required(),
  severity: Joi.string().valid('low', 'medium', 'high', 'critical').default('medium'),
  location: Joi.object({
    latitude: Joi.number().min(-90).max(90).optional(),
    longitude: Joi.number().min(-180).max(180).optional(),
  }).optional(),
  estimatedDelay: Joi.number().positive().optional(),
});

// Complete delivery validation
export const completeDeliverySchema = Joi.object({
  deliveredAt: Joi.date().iso().required(),
  proofOfDelivery: Joi.object({
    recipientName: Joi.string().required(),
    recipientSignature: Joi.string().optional(),
    deliveryPhoto: Joi.string().optional(),
    notes: Joi.string().max(500).optional(),
  }).required(),
  actualLocation: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
  }).required(),
});

// List shipments query validation
export const listShipmentsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().optional(),
  msmeId: Joi.string().uuid().optional(),
  buyerMsmeId: Joi.string().uuid().optional(),
  driverId: Joi.string().uuid().optional(),
  priority: Joi.string().optional(),
});
