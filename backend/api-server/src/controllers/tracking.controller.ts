/**
 * Tracking Controller
 * 
 * Handles HTTP requests for vehicle location tracking and sessions
 */

import { Request, Response } from 'express';
import { trackingService } from '../services/tracking.service';
import { detectionService } from '../services/detection.service';
import {
  AuthRequest,
  LocationUpdate,
  LocationValidationError,
  TrackingSessionNotFoundError,
  ActiveSessionExistsError
} from '../types';
import { successResponse, errorResponse } from '../utils/response';

// ==========================================================================
// Update Location
// ==========================================================================

export const updateLocation = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    // Driver authorization: can only update own vehicle
    if (authReq.user.role === 'Driver') {
      const driverId = authReq.user.driverId;
      
      // Get driver's assigned vehicle
      // TODO: Implement proper driver-vehicle lookup
      // For now, validate that vehicleId matches driver's assignment
      const { vehicleId } = req.body;
      
      // This would need to query the database to verify driver assignment
      // Simplified for now - in production, add proper validation
    }
    
    const locationData: LocationUpdate = {
      vehicleId: req.body.vehicleId,
      latitude: parseFloat(req.body.latitude),
      longitude: parseFloat(req.body.longitude),
      speed: req.body.speed ? parseFloat(req.body.speed) : undefined,
      heading: req.body.heading ? parseFloat(req.body.heading) : undefined,
      accuracy: req.body.accuracy ? parseFloat(req.body.accuracy) : undefined,
      timestamp: req.body.timestamp ? new Date(req.body.timestamp) : undefined
    };
    
    // Update location
    const location = await trackingService.updateLocation(locationData);
    
    // Check geofences (async, don't wait)
    detectionService.checkGeofences(location).catch(error => {
      console.error('Error checking geofences:', error);
    });
    
    // TODO: Broadcast via WebSocket (Task 7)
    
    return successResponse(res, location, ['Location updated successfully'], 201);
  } catch (error) {
    if (error instanceof LocationValidationError) {
      return errorResponse(res, 'VALIDATION_ERROR', error.message, 400);
    }
    
    console.error('Error updating location:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to update location', 500);
  }
};

// ==========================================================================
// Get Current Vehicle Location
// ==========================================================================

export const getCurrentLocation = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { vehicleId } = req.params;
    
    // Role-based authorization
    // TODO: Implement proper authorization checks based on user role
    // - Admin: can view all vehicles
    // - MSME_Seller: can view vehicles for their shipments
    // - MSME_Buyer: can view vehicles for purchased shipments
    // - Driver: can view own vehicle only
    
    const location = await trackingService.getCurrentLocation(vehicleId);
    
    if (!location) {
      return errorResponse(res, 'NOT_FOUND', 'No location data found for this vehicle', 404);
    }
    
    return successResponse(res, location, ['Location retrieved successfully']);
  } catch (error) {
    console.error('Error getting current location:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get location', 500);
  }
};

// ==========================================================================
// Get Shipment Tracking
// ==========================================================================

export const getShipmentTracking = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { shipmentId } = req.params;
    
    // Role-based authorization
    // TODO: Implement proper authorization checks
    // - Admin: can view all shipments
    // - MSME_Seller: can view own shipments
    // - MSME_Buyer: can view purchased shipments
    
    const trackingData = await trackingService.getShipmentTracking(shipmentId);
    
    return successResponse(res, trackingData, ['Tracking data retrieved successfully']);
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return errorResponse(res, 'NOT_FOUND', error.message, 404);
    }
    
    console.error('Error getting shipment tracking:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get tracking data', 500);
  }
};

// ==========================================================================
// Get Session
// ==========================================================================

export const getSession = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { sessionId } = req.params;
    
    const session = await trackingService.getSession(sessionId);
    
    if (!session) {
      return errorResponse(res, 'NOT_FOUND', 'Session not found', 404);
    }
    
    // TODO: Implement authorization check
    // Verify user has permission to view this session
    
    return successResponse(res, session, ['Session retrieved successfully']);
  } catch (error) {
    console.error('Error getting session:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get session', 500);
  }
};

// ==========================================================================
// Start Session
// ==========================================================================

export const startSession = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    // Only Admin and MSME_Seller can start sessions
    if (!['Admin', 'Super_Admin', 'MSME_Seller'].includes(authReq.user.role)) {
      return errorResponse(res, 'FORBIDDEN', 'Insufficient permissions', 403);
    }
    
    const { vehicleId, shipmentId } = req.body;
    
    if (!vehicleId || !shipmentId) {
      return errorResponse(res, 'VALIDATION_ERROR', 'vehicleId and shipmentId are required', 400);
    }
    
    const session = await trackingService.startSession(vehicleId, shipmentId);
    
    return successResponse(res, session, ['Session started successfully'], 201);
  } catch (error) {
    if (error instanceof ActiveSessionExistsError) {
      return errorResponse(res, 'CONFLICT', error.message, 409);
    }
    
    console.error('Error starting session:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to start session', 500);
  }
};

// ==========================================================================
// End Session
// ==========================================================================

export const endSession = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authentication
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    // Only Admin and MSME_Seller can end sessions
    if (!['Admin', 'Super_Admin', 'MSME_Seller'].includes(authReq.user.role)) {
      return errorResponse(res, 'FORBIDDEN', 'Insufficient permissions', 403);
    }
    
    const { sessionId } = req.params;
    
    await trackingService.endSession(sessionId);
    
    return res.status(204).send();
  } catch (error) {
    if (error instanceof TrackingSessionNotFoundError) {
      return errorResponse(res, 'NOT_FOUND', error.message, 404);
    }
    
    console.error('Error ending session:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to end session', 500);
  }
};

