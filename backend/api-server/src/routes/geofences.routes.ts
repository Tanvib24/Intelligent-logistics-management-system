/**
 * Geofences Routes
 * 
 * API routes for geofence management
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  createGeofence,
  getGeofence,
  listGeofences,
  updateGeofence,
  deleteGeofence,
  getGeofenceConfig
} from '../controllers/geofences.controller';

const router = Router();

// All geofence routes require authentication
router.use(authenticate);

/**
 * GET /api/geofences/config
 * Get static geofence configuration (Phase-1)
 * Auth: All authenticated users
 */
router.get('/config', getGeofenceConfig);

/**
 * POST /api/geofences
 * Create a new geofence
 * Auth: Admin, MSME_Seller
 */
router.post('/', createGeofence);

/**
 * GET /api/geofences
 * List all geofences with optional filters
 * Auth: All authenticated users
 */
router.get('/', listGeofences);

/**
 * GET /api/geofences/:id
 * Get a specific geofence by ID
 * Auth: All authenticated users
 */
router.get('/:id', getGeofence);

/**
 * PUT /api/geofences/:id
 * Update a geofence
 * Auth: Admin, Owner
 */
router.put('/:id', updateGeofence);

/**
 * DELETE /api/geofences/:id
 * Soft delete a geofence
 * Auth: Admin, Owner
 */
router.delete('/:id', deleteGeofence);

export default router;

