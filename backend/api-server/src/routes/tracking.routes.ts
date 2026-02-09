/**
 * Tracking Routes
 * 
 * API routes for vehicle location tracking and session management
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  updateLocation,
  getCurrentLocation,
  getShipmentTracking,
  getSession,
  startSession,
  endSession
} from '../controllers/tracking.controller';

const router = Router();

// All tracking routes require authentication
router.use(authenticate);

/**
 * POST /api/tracking/location
 * Update vehicle location
 * Auth: Driver (own vehicle), Admin
 * Body: { vehicleId, latitude, longitude, speed?, heading?, accuracy?, timestamp? }
 */
router.post('/location', updateLocation);

/**
 * GET /api/tracking/vehicle/:vehicleId
 * Get current vehicle location
 * Auth: Admin, MSME (own shipments), Driver (own vehicle)
 */
router.get('/vehicle/:vehicleId', getCurrentLocation);

/**
 * GET /api/tracking/shipment/:shipmentId
 * Get shipment tracking data
 * Auth: Admin, MSME_Seller (own), MSME_Buyer (purchased)
 */
router.get('/shipment/:shipmentId', getShipmentTracking);

/**
 * GET /api/tracking/sessions/:sessionId
 * Get tracking session details
 * Auth: Admin, MSME (own shipments)
 */
router.get('/sessions/:sessionId', getSession);

/**
 * POST /api/tracking/sessions
 * Start a new tracking session
 * Auth: Admin, MSME_Seller
 * Body: { vehicleId, shipmentId }
 */
router.post('/sessions', startSession);

/**
 * PUT /api/tracking/sessions/:sessionId/end
 * End a tracking session
 * Auth: Admin, MSME_Seller
 */
router.put('/sessions/:sessionId/end', endSession);

export default router;

