/**
 * Geofences Controller
 * 
 * Handles HTTP requests for geofence management
 */

import { Request, Response } from 'express';
import { geofenceService } from '../services/geofence.service';
import { getAllGeofences } from '../services/geofenceDetection.service';
import { 
  AuthRequest,
  CreateGeofenceDTO,
  UpdateGeofenceDTO,
  GeofenceFilters,
  GeofenceValidationError,
  GeofenceNotFoundError,
  GeofenceAuthorizationError
} from '../types';
import { successResponse, errorResponse } from '../utils/response';

// ==========================================================================
// Create Geofence
// ==========================================================================

export const createGeofence = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    // Check authorization (Admin or MSME_Seller only)
    if (!authReq.user || !['Admin', 'Super_Admin', 'MSME_Seller'].includes(authReq.user.role)) {
      return errorResponse(res, 'UNAUTHORIZED', 'Only Admin and MSME_Seller can create geofences', 403);
    }
    
    const data: CreateGeofenceDTO = req.body;
    const userId = authReq.user.userId;
    
    const geofence = await geofenceService.createGeofence(data, userId);
    
    return successResponse(res, geofence, ['Geofence created successfully'], 201);
  } catch (error) {
    if (error instanceof GeofenceValidationError) {
      return errorResponse(res, 'VALIDATION_ERROR', error.message, 400);
    }
    
    console.error('Error creating geofence:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to create geofence', 500);
  }
};

// ==========================================================================
// Get Geofence
// ==========================================================================

export const getGeofence = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const geofence = await geofenceService.getGeofence(id);
    
    if (!geofence) {
      return errorResponse(res, 'NOT_FOUND', 'Geofence not found', 404);
    }
    
    return successResponse(res, geofence, ['Geofence retrieved successfully']);
  } catch (error) {
    console.error('Error getting geofence:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get geofence', 500);
  }
};

// ==========================================================================
// List Geofences
// ==========================================================================

export const listGeofences = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    const filters: GeofenceFilters = {
      type: req.query.type as any,
      createdBy: req.query.createdBy as string,
      includeDeleted: req.query.includeDeleted === 'true',
      limit: req.query.limit ? parseInt(req.query.limit as string) : 100,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0
    };
    
    // Role-based filtering
    if (authReq.user?.role === 'MSME_Seller') {
      // MSME_Seller can only see their own geofences
      filters.createdBy = authReq.user.userId;
    }
    
    const geofences = await geofenceService.listGeofences(filters);
    
    return successResponse(res, geofences, ['Geofences retrieved successfully']);
  } catch (error) {
    console.error('Error listing geofences:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to list geofences', 500);
  }
};

// ==========================================================================
// Update Geofence
// ==========================================================================

export const updateGeofence = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { id } = req.params;
    const data: UpdateGeofenceDTO = req.body;
    const userId = authReq.user.userId;
    const userRole = authReq.user.role;
    
    const geofence = await geofenceService.updateGeofence(id, data, userId, userRole);
    
    return successResponse(res, geofence, ['Geofence updated successfully']);
  } catch (error) {
    if (error instanceof GeofenceNotFoundError) {
      return errorResponse(res, 'NOT_FOUND', error.message, 404);
    }
    
    if (error instanceof GeofenceAuthorizationError) {
      return errorResponse(res, 'FORBIDDEN', error.message, 403);
    }
    
    if (error instanceof GeofenceValidationError) {
      return errorResponse(res, 'VALIDATION_ERROR', error.message, 400);
    }
    
    console.error('Error updating geofence:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to update geofence', 500);
  }
};

// ==========================================================================
// Delete Geofence
// ==========================================================================

export const deleteGeofence = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    
    if (!authReq.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }
    
    const { id } = req.params;
    const userId = authReq.user.userId;
    const userRole = authReq.user.role;
    
    await geofenceService.deleteGeofence(id, userId, userRole);
    
    return res.status(204).send();
  } catch (error) {
    if (error instanceof GeofenceNotFoundError) {
      return errorResponse(res, 'NOT_FOUND', error.message, 404);
    }
    
    if (error instanceof GeofenceAuthorizationError) {
      return errorResponse(res, 'FORBIDDEN', error.message, 403);
    }
    
    console.error('Error deleting geofence:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to delete geofence', 500);
  }
};

// ==========================================================================
// Phase-1: Get Static Geofence Configuration
// ==========================================================================

/**
 * Get all static geofence zones from configuration
 * GET /api/geofences/config
 * 
 * This endpoint returns the Phase-1 static geofence configuration
 * for map visualization and monitoring purposes.
 */
export const getGeofenceConfig = async (req: Request, res: Response) => {
  try {
    const geofences = getAllGeofences();
    
    return successResponse(res, {
      geofences,
      metadata: {
        total_zones: geofences.length,
        phase: 'Phase-1',
        note: 'Static geofence configuration. Zones are predefined and do not change dynamically.'
      }
    }, ['Geofence configuration retrieved successfully']);
  } catch (error) {
    console.error('Error getting geofence config:', error);
    return errorResponse(res, 'INTERNAL_ERROR', 'Failed to get geofence configuration', 500);
  }
};
