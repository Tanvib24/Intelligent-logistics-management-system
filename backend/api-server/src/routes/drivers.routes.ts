import { Router } from 'express';
import {
  getDriver,
  listDrivers,
  getAvailableDrivers,
  getCurrentShipment,
} from '../controllers/drivers.controller';
import { authenticate, authorize, checkDriverOwnership } from '../middleware/auth.middleware';
import { validateQuery } from '../middleware/validation.middleware';
import { listDriversQuerySchema, availableDriversQuerySchema } from '../validators/drivers.validator';
import { cacheDriverList } from '../middleware/cache.middleware';
import { UserRole } from '../types';

const router = Router();

// All driver routes require authentication
router.use(authenticate);

// GET /api/drivers/available - Get available drivers
router.get(
  '/available',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateQuery(availableDriversQuerySchema),
  getAvailableDrivers
);

// GET /api/drivers/:driverId - Get driver details
router.get(
  '/:driverId',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DRIVER),
  checkDriverOwnership('driverId'),
  getDriver
);

// GET /api/drivers/:driverId/current-shipment - Get driver's current shipment
router.get(
  '/:driverId/current-shipment',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DRIVER),
  checkDriverOwnership('driverId'),
  getCurrentShipment
);

// GET /api/drivers - List drivers (with caching)
router.get(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER),
  validateQuery(listDriversQuerySchema),
  cacheDriverList(),
  listDrivers
);

export default router;
