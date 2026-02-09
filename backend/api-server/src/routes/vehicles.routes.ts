import { Router } from 'express';
import {
  registerVehicle,
  getVehicle,
  listVehicles,
  getAvailableVehicles,
  assignDriverToVehicle,
} from '../controllers/vehicles.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validation.middleware';
import {
  registerVehicleSchema,
  assignDriverToVehicleSchema,
  listVehiclesQuerySchema,
  availableVehiclesQuerySchema,
} from '../validators/vehicles.validator';
import { cacheVehicleList } from '../middleware/cache.middleware';
import { UserRole } from '../types';

const router = Router();

// All vehicle routes require authentication
router.use(authenticate);

// POST /api/vehicles - Register vehicle
router.post(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateBody(registerVehicleSchema),
  registerVehicle
);

// GET /api/vehicles/available - Get available vehicles
router.get(
  '/available',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateQuery(availableVehiclesQuerySchema),
  getAvailableVehicles
);

// POST /api/vehicles/:vehicleId/assign-driver - Assign driver to vehicle
router.post(
  '/:vehicleId/assign-driver',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateBody(assignDriverToVehicleSchema),
  assignDriverToVehicle
);

// GET /api/vehicles/:vehicleId - Get vehicle details
router.get(
  '/:vehicleId',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DRIVER),
  getVehicle
);

// GET /api/vehicles - List vehicles (with caching)
router.get(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER),
  validateQuery(listVehiclesQuerySchema),
  cacheVehicleList(),
  listVehicles
);

export default router;
