/**
 * Analytics Routes
 * 
 * Defines routes for analytics endpoints
 * 
 * Requirements: 6.1, 6.6, 6.8, 6.9
 */

import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All analytics routes require authentication
router.use(authenticate);

/**
 * GET /api/analytics/trip/:sessionId
 * Get trip summary for a tracking session
 * 
 * Auth: Admin, MSME (own shipments)
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 */
router.get('/trip/:sessionId', (req, res) => 
  analyticsController.getTripSummary(req as any, res)
);

/**
 * GET /api/analytics/heatmap
 * Get heatmap data for location density
 * 
 * Query params:
 * - startDate: ISO date string (required)
 * - endDate: ISO date string (required)
 * - vehicleId: UUID (optional)
 * - gridSize: number (optional, default 0.01)
 * 
 * Auth: Admin
 * 
 * Requirements: 6.6, 6.7
 */
router.get('/heatmap', (req, res) => 
  analyticsController.getHeatmap(req as any, res)
);

/**
 * GET /api/analytics/route-history/:vehicleId
 * Get route history for a vehicle
 * 
 * Query params:
 * - startDate: ISO date string (required)
 * - endDate: ISO date string (required)
 * 
 * Auth: Admin, MSME (own shipments)
 * 
 * Requirements: 6.8, 15.2
 */
router.get('/route-history/:vehicleId', (req, res) => 
  analyticsController.getRouteHistory(req as any, res)
);

export default router;
