/**
 * Alerts Controller
 * 
 * Handles HTTP requests for alert management
 * 
 * Requirements: 13.6, 13.7
 */

import { Request, Response } from 'express';
import { alertService } from '../services/alert.service';
import { AuthRequest } from '../types';
import { successResponse, errorResponse } from '../utils/response';

// ==========================================================================
// Get Unacknowledged Alerts
// ==========================================================================

/**
 * Get unacknowledged alerts
 * 
 * Requirement 13.6: Display unacknowledged alerts in notifications panel
 */
export const getUnacknowledgedAlerts = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    // Parse limit from query params
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    
    if (isNaN(limit) || limit < 1 || limit > 100) {
      return errorResponse(res, 'VALIDATION_ERROR', 'Limit must be between 1 and 100', 400);
    }
    
    const alerts = await alertService.getUnacknowledgedAlerts(limit);
    
    return successResponse(res, alerts, ['Alerts retrieved successfully']);
  } catch (error) {
    console.error('Error getting unacknowledged alerts:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get alerts', 500);
  }
};

// ==========================================================================
// Acknowledge Alert
// ==========================================================================

/**
 * Acknowledge an alert
 * 
 * Requirement 13.7: Update alert status on acknowledgment
 */
export const acknowledgeAlert = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { alertId } = req.params;
    
    if (!alertId) {
      return errorResponse(res, 'VALIDATION_ERROR', 'Alert ID is required', 400);
    }
    
    // Acknowledge the alert with the current user's ID
    const alert = await alertService.acknowledgeAlert(alertId, authReq.user.userId);
    
    return successResponse(res, alert, ['Alert acknowledged successfully']);
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return errorResponse(res, 'NOT_FOUND', error.message, 404);
    }
    
    console.error('Error acknowledging alert:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to acknowledge alert', 500);
  }
};
