/**
 * Alerts Routes
 * 
 * API endpoints for alert management
 * 
 * Requirements: 13.6, 13.7
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getUnacknowledgedAlerts,
  acknowledgeAlert
} from '../controllers/alerts.controller';

const router = Router();

// All alert routes require authentication
router.use(authenticate);

/**
 * GET /api/alerts/unacknowledged
 * Get unacknowledged alerts
 * 
 * Query params:
 * - limit: number (optional, default 50, max 100)
 * 
 * Requirement 13.6: Display unacknowledged alerts
 */
router.get('/unacknowledged', getUnacknowledgedAlerts);

/**
 * POST /api/alerts/:alertId/acknowledge
 * Acknowledge an alert
 * 
 * Requirement 13.7: Update alert status on acknowledgment
 */
router.post('/:alertId/acknowledge', acknowledgeAlert);

export default router;
