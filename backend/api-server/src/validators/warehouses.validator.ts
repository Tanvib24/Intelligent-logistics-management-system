import Joi from 'joi';

// Address schema
const addressSchema = Joi.object({
  street: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  pincode: Joi.string().pattern(/^\d{6}$/).required(),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
});

// Register warehouse validation
export const registerWarehouseSchema = Joi.object({
  msmeId: Joi.string().uuid().optional(), // Optional - will use user's msmeId if not provided
  name: Joi.string().max(200).required(),
  address: addressSchema.required(),
  capacity: Joi.object({
    totalArea: Joi.number().positive().optional(),
    storageType: Joi.string().optional(),
  }).optional(),
  contactPerson: Joi.object({
    name: Joi.string().required(),
    phone: Joi.string().pattern(/^\d{10}$/).required(),
    email: Joi.string().email().optional(),
  }).required(),
  operatingHours: Joi.object({
    openTime: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
    closeTime: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
    workingDays: Joi.array().items(Joi.string()).optional(),
  }).optional(),
});

// Update warehouse validation
export const updateWarehouseSchema = Joi.object({
  name: Joi.string().max(200).optional(),
  address: addressSchema.optional(),
  capacity: Joi.object({
    totalArea: Joi.number().positive().optional(),
    storageType: Joi.string().optional(),
  }).optional(),
  contactPerson: Joi.object({
    name: Joi.string().optional(),
    phone: Joi.string().pattern(/^\d{10}$/).optional(),
    email: Joi.string().email().optional(),
  }).optional(),
  operatingHours: Joi.object({
    openTime: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
    closeTime: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
    workingDays: Joi.array().items(Joi.string()).optional(),
  }).optional(),
  status: Joi.string().valid('active', 'inactive').optional(),
});

// Stock in validation
export const stockInSchema = Joi.object({
  productName: Joi.string().required(),
  quantity: Joi.number().positive().required(),
  unit: Joi.string().required(),
  batchNumber: Joi.string().optional(),
  supplierName: Joi.string().optional(),
  receivedDate: Joi.date().iso().required(),
  expiryDate: Joi.date().iso().optional(),
  notes: Joi.string().max(500).optional(),
});

// Reserve stock validation
export const reserveStockSchema = Joi.object({
  shipmentId: Joi.string().uuid().required(),
  items: Joi.array().items(
    Joi.object({
      productName: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit: Joi.string().required(),
    })
  ).min(1).required(),
});

// Stock out validation
export const stockOutSchema = Joi.object({
  shipmentId: Joi.string().uuid().required(),
  reservationId: Joi.string().uuid().optional(),
  items: Joi.array().items(
    Joi.object({
      productName: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit: Joi.string().required(),
      batchNumber: Joi.string().optional(),
    })
  ).min(1).required(),
  dispatchedDate: Joi.date().iso().required(),
  notes: Joi.string().max(500).optional(),
});

// List warehouses query validation
export const listWarehousesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  msmeId: Joi.string().uuid().optional(),
  status: Joi.string().valid('active', 'inactive').optional(),
  city: Joi.string().optional(),
  state: Joi.string().optional(),
});
