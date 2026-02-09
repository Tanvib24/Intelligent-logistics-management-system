/**
 * Analytics Controller
 * 
 * Handles analytics API endpoints for trip summaries, route history, and heatmaps
 * 
 * Requirements: 6.1, 6.6, 6.8, 6.9
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { analyticsService } from '../services/analytics.service';
import { successResponse, errorResponse } from '../utils/response';

// ============================================================================
// Analytics Controller
// ============================================================================

export class AnalyticsController {
  
  /**
   * Get trip summary for a tracking session
   * 
   * GET /api/analytics/trip/:sessionId
   * 
   * Requirements:
   * - 6.1: Provide trip summary endpoint
   * - 6.2: Calculate total distance
   * - 6.3: Calculate trip duration
   * - 6.4: Calculate average speed
   * - 6.5: List geofences visited
   */
  async getTripSummary(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { sessionId } = (req as any).params;
      
      if (!sessionId) {
        errorResponse(res, 'VALIDATION_ERROR', 'Session ID is required', 400);
        return;
      }
      
      // TODO: Add authorization check - verify user has access to this session
      // For now, allow all authenticated users
      
      const tripSummary = await analyticsService.getTripSummary(sessionId);
      
      successResponse(res, tripSummary, ['Trip summary retrieved successfully']);
    } catch (error: any) {
      console.error('Error getting trip summary:', error);
      
      if (error.message.includes('not found')) {
        errorResponse(res, 'NOT_FOUND', error.message, 404);
      } else {
        errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve trip summary', 500);
      }
    }
  }
  
  /**
   * Get heatmap data for location density
   * 
   * GET /api/analytics/heatmap
   * 
   * Query params:
   * - startDate: ISO date string
   * - endDate: ISO date string
   * - vehicleId: (optional) UUID
   * - gridSize: (optional) number (default 0.01)
   * 
   * Requirements:
   * - 6.6: Provide heatmap endpoint
   * - 6.7: Aggregate location points into grid cells
   */
  async getHeatmap(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { startDate, endDate, vehicleId, gridSize } = (req as any).query;
      
      // Validate required parameters
      if (!startDate || !endDate) {
        errorResponse(res, 'VALIDATION_ERROR', 'startDate and endDate are required', 400);
        return;
      }
      
      // Parse dates
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        errorResponse(res, 'VALIDATION_ERROR', 'Invalid date format', 400);
        return;
      }
      
      if (start > end) {
        errorResponse(res, 'VALIDATION_ERROR', 'startDate must be before endDate', 400);
        return;
      }
      
      // Parse grid size
      const parsedGridSize = gridSize ? parseFloat(gridSize as string) : 0.01;
      
      if (isNaN(parsedGridSize) || parsedGridSize <= 0) {
        errorResponse(res, 'VALIDATION_ERROR', 'Invalid grid size', 400);
        return;
      }
      
      // TODO: Add authorization check based on user role
      // Admin: all vehicles
      // MSME_Seller: only their warehouse shipments
      // MSME_Buyer: only purchased shipments
      
      const heatmapData = await analyticsService.getHeatmapData(
        { startDate: start, endDate: end },
        vehicleId as string | undefined,
        parsedGridSize
      );
      
      successResponse(res, heatmapData, ['Heatmap data retrieved successfully']);
    } catch (error: any) {
      console.error('Error getting heatmap data:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve heatmap data', 500);
    }
  }
  
  /**
   * Get route history for a vehicle
   * 
   * GET /api/analytics/route-history/:vehicleId
   * 
   * Query params:
   * - startDate: ISO date string
   * - endDate: ISO date string
   * 
   * Requirements:
   * - 6.8: Provide route history endpoint
   * - 15.2: Retrieve location points in chronological order
   */
  async getRouteHistory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { vehicleId } = (req as any).params;
      const { startDate, endDate } = (req as any).query;
      
      // Validate required parameters
      if (!vehicleId) {
        errorResponse(res, 'VALIDATION_ERROR', 'Vehicle ID is required', 400);
        return;
      }
      
      if (!startDate || !endDate) {
        errorResponse(res, 'VALIDATION_ERROR', 'startDate and endDate are required', 400);
        return;
      }
      
      // Parse dates
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        errorResponse(res, 'VALIDATION_ERROR', 'Invalid date format', 400);
        return;
      }
      
      if (start > end) {
        errorResponse(res, 'VALIDATION_ERROR', 'startDate must be before endDate', 400);
        return;
      }
      
      // TODO: Add authorization check - verify user has access to this vehicle
      
      const routeHistory = await analyticsService.getRouteHistory(
        vehicleId,
        { startDate: start, endDate: end }
      );
      
      successResponse(res, routeHistory, ['Route history retrieved successfully']);
    } catch (error: any) {
      console.error('Error getting route history:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve route history', 500);
    }
  }
}

// Export singleton instance
export const analyticsController = new AnalyticsController();
