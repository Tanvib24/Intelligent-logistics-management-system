/**
 * Geofence Types and Interfaces
 * 
 * Defines types for geofence management including geometry types,
 * geofence types, and DTOs for CRUD operations.
 */

// ============================================================================
// Geometry Types
// ============================================================================

export interface Point {
  latitude: number;
  longitude: number;
}

export interface CircularGeometry {
  type: 'circle';
  center: Point;
  radius: number; // meters (50-2000)
}

export interface PolygonGeometry {
  type: 'polygon';
  coordinates: Point[]; // minimum 3 vertices
}

export type Geometry = CircularGeometry | PolygonGeometry;

// ============================================================================
// Geofence Types
// ============================================================================

export enum GeofenceType {
  WAREHOUSE_ZONE = 'warehouse_zone',
  BUYER_LOCATION = 'buyer_location',
  RISK_ZONE = 'risk_zone',
  CUSTOM_ZONE = 'custom_zone'
}

// ============================================================================
// Geofence Entity
// ============================================================================

export interface Geofence {
  id: string;
  name: string;
  type: GeofenceType;
  geometry: Geometry;
  radius: number | null; // Only for circular geofences
  metadata: Record<string, any>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

// ============================================================================
// DTOs (Data Transfer Objects)
// ============================================================================

export interface CreateGeofenceDTO {
  name: string;
  type: GeofenceType;
  geometry: Geometry;
  metadata?: Record<string, any>;
}

export interface UpdateGeofenceDTO {
  name?: string;
  type?: GeofenceType;
  geometry?: Geometry;
  metadata?: Record<string, any>;
}

export interface GeofenceFilters {
  type?: GeofenceType;
  createdBy?: string;
  includeDeleted?: boolean;
  limit?: number;
  offset?: number;
}

// ============================================================================
// Database Row Type
// ============================================================================

export interface GeofenceRow {
  id: string;
  name: string;
  type: string;
  geometry: any; // PostGIS geometry object
  radius: string | null; // NUMERIC from database
  metadata: any; // JSONB from database
  created_by: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

// ============================================================================
// Validation Errors
// ============================================================================

export class GeofenceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeofenceValidationError';
  }
}

export class GeofenceNotFoundError extends Error {
  constructor(geofenceId: string) {
    super(`Geofence not found: ${geofenceId}`);
    this.name = 'GeofenceNotFoundError';
  }
}

export class GeofenceAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeofenceAuthorizationError';
  }
}
