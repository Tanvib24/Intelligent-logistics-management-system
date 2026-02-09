/**
 * Routes Controller
 * 
 * Phase-1: Static route configuration endpoints
 * Provides route data for map visualization and admin review
 */

import { Request, Response } from 'express';
import { successResponse, errorResponse } from '../utils/response';
import {
  getAllRoutes,
  getRouteById,
  getFallbackRoutes,
  getRouteRecommendations,
  findAlternativeRoute,
  calculateETAImpact
} from '../services/routeSelection.service';

/**
 * Get all available routes
 * GET /api/routes
 */
export async function getRoutes(req: Request, res: Response): Promise<void> {
  try {
    const routes = getAllRoutes();
    
    successResponse(res, routes, ['Routes retrieved successfully']);
  } catch (error: any) {
    console.error('[RoutesController] Error getting routes:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve routes', 500);
  }
}

/**
 * Get route by ID
 * GET /api/routes/:routeId
 */
export async function getRoute(req: Request, res: Response): Promise<void> {
  try {
    const { routeId } = req.params;
    
    const route = getRouteById(routeId);
    
    if (!route) {
      errorResponse(res, 'NOT_FOUND', 'Route not found', 404);
      return;
    }
    
    successResponse(res, route, ['Route retrieved successfully']);
  } catch (error: any) {
    console.error('[RoutesController] Error getting route:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve route', 500);
  }
}

/**
 * Get fallback routes for a route
 * GET /api/routes/:routeId/fallbacks
 */
export async function getRouteFallbacks(req: Request, res: Response): Promise<void> {
  try {
    const { routeId } = req.params;
    
    const fallbacks = getFallbackRoutes(routeId);
    
    successResponse(res, fallbacks, ['Fallback routes retrieved successfully']);
  } catch (error: any) {
    console.error('[RoutesController] Error getting fallback routes:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve fallback routes', 500);
  }
}

/**
 * Get route recommendations for a vehicle
 * POST /api/routes/recommendations
 * Body: { vehicle_id, vehicle_type, vehicle_height_meters?, vehicle_weight_kg? }
 */
export async function getVehicleRouteRecommendations(req: Request, res: Response): Promise<void> {
  try {
    const { vehicle_id, vehicle_type, vehicle_height_meters, vehicle_weight_kg } = req.body;
    
    if (!vehicle_id || !vehicle_type) {
      errorResponse(res, 'BAD_REQUEST', 'vehicle_id and vehicle_type are required', 400);
      return;
    }
    
    const vehicleInfo = {
      vehicle_id,
      vehicle_type,
      vehicle_height_meters,
      vehicle_weight_kg
    };
    
    const recommendations = getRouteRecommendations(vehicleInfo);
    
    successResponse(res, recommendations, ['Route recommendations retrieved successfully']);
  } catch (error: any) {
    console.error('[RoutesController] Error getting route recommendations:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve route recommendations', 500);
  }
}

/**
 * Find alternative route
 * POST /api/routes/alternative
 * Body: { current_route_id, vehicle_id, vehicle_type, reason }
 */
export async function findAlternative(req: Request, res: Response): Promise<void> {
  try {
    const { current_route_id, vehicle_id, vehicle_type, vehicle_height_meters, vehicle_weight_kg, reason } = req.body;
    
    if (!current_route_id || !vehicle_id || !vehicle_type || !reason) {
      errorResponse(res, 'BAD_REQUEST', 'current_route_id, vehicle_id, vehicle_type, and reason are required', 400);
      return;
    }
    
    const vehicleInfo = {
      vehicle_id,
      vehicle_type,
      vehicle_height_meters,
      vehicle_weight_kg
    };
    
    const alternativeRoute = findAlternativeRoute(current_route_id, vehicleInfo, reason);
    
    if (!alternativeRoute) {
      errorResponse(res, 'NOT_FOUND', 'No alternative route found', 404);
      return;
    }
    
    // Calculate ETA impact
    const currentRoute = getRouteById(current_route_id);
    const etaImpact = currentRoute ? calculateETAImpact(currentRoute, alternativeRoute) : null;
    
    successResponse(res, {
      alternative_route: alternativeRoute,
      eta_impact: etaImpact
    }, ['Alternative route found']);
  } catch (error: any) {
    console.error('[RoutesController] Error finding alternative route:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to find alternative route', 500);
  }
}
