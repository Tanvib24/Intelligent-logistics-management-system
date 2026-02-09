import { Router } from 'express';
import {
  createShipment,
  assignDriver,
  getShipment,
  listShipments,
  completeDelivery,
  getShipmentTracking,
} from '../controllers/shipments.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validation.middleware';
import {
  createShipmentSchema,
  assignDriverSchema,
  completeDeliverySchema,
  listShipmentsQuerySchema,
} from '../validators/shipments.validator';
import { cacheShipmentList } from '../middleware/cache.middleware';
import { UserRole } from '../types';

const router = Router();

// All shipment routes require authentication
router.use(authenticate);

// POST /api/shipments - Create shipment
router.post(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(createShipmentSchema),
  createShipment
);

// POST /api/shipments/:shipmentId/assign-driver - Assign driver
router.post(
  '/:shipmentId/assign-driver',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateBody(assignDriverSchema),
  assignDriver
);

// POST /api/shipments/:shipmentId/complete - Complete delivery
router.post(
  '/:shipmentId/complete',
  authorize(UserRole.SUPER_ADMIN, UserRole.DRIVER),
  validateBody(completeDeliverySchema),
  completeDelivery
);

// GET /api/shipments/:shipmentId - Get shipment details
router.get(
  '/:shipmentId',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER, UserRole.DRIVER),
  getShipment
);

// GET /api/shipments/:shipmentId/tracking - Get shipment tracking
router.get(
  '/:shipmentId/tracking',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER, UserRole.DRIVER),
  getShipmentTracking
);

// GET /api/shipments - List shipments (with caching)
router.get(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER, UserRole.DRIVER),
  validateQuery(listShipmentsQuerySchema),
  cacheShipmentList(),
  listShipments
);

export default router;
