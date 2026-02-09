import { Router } from 'express';
import {
  registerWarehouse,
  getWarehouse,
  listWarehouses,
  updateWarehouse,
  recordStockIn,
  reserveStock,
  approveStockOut,
} from '../controllers/warehouses.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validation.middleware';
import {
  registerWarehouseSchema,
  updateWarehouseSchema,
  stockInSchema,
  reserveStockSchema,
  stockOutSchema,
  listWarehousesQuerySchema,
} from '../validators/warehouses.validator';
import { UserRole } from '../types';

const router = Router();

// All warehouse routes require authentication
router.use(authenticate);

// POST /api/warehouses - Register warehouse
router.post(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(registerWarehouseSchema),
  registerWarehouse
);

// PUT /api/warehouses/:warehouseId - Update warehouse
router.put(
  '/:warehouseId',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(updateWarehouseSchema),
  updateWarehouse
);

// POST /api/warehouses/:warehouseId/stock-in - Record stock in
router.post(
  '/:warehouseId/stock-in',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(stockInSchema),
  recordStockIn
);

// POST /api/warehouses/:warehouseId/reserve-stock - Reserve stock
router.post(
  '/:warehouseId/reserve-stock',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(reserveStockSchema),
  reserveStock
);

// POST /api/warehouses/:warehouseId/stock-out - Approve stock out
router.post(
  '/:warehouseId/stock-out',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  validateBody(stockOutSchema),
  approveStockOut
);

// GET /api/warehouses/:warehouseId - Get warehouse details
router.get(
  '/:warehouseId',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER),
  getWarehouse
);

// GET /api/warehouses - List warehouses
router.get(
  '/',
  authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MSME_SELLER, UserRole.MSME_BUYER),
  validateQuery(listWarehousesQuerySchema),
  listWarehouses
);

export default router;
