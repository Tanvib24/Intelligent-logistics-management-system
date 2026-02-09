/**
 * Tracking Types and Interfaces
 * 
 * Defines types for vehicle location tracking, sessions, and related operations.
 */

import { Point } from './geofence.types';

// ============================================================================
// Location Update Types
// ============================================================================

export interface LocationUpdate {
  vehicleId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp?: Date;
}

export interface VehicleLocation {
  id: string;
  vehicleId: string;
  location: Point;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  timestamp: Date;
  sessionId: string | null;
}

// ============================================================================
// Tracking Session Types
// ============================================================================

export enum SessionStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface TrackingSession {
  id: string;
  vehicleId: string;
  shipmentId: string | null;
  startTime: Date;
  endTime: Date | null;
  status: SessionStatus;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// Shipment Tracking Data
// ============================================================================

export interface ShipmentTrackingData {
  shipmentId: string;
  vehicleId: string | null;
  currentLocation: VehicleLocation | null;
  lastUpdate: Date | null;
  session: TrackingSession | null;
}

// ============================================================================
// Database Row Types
// ============================================================================

export interface VehicleLocationRow {
  id: string;
  vehicle_id: string;
  location: any; // PostGIS POINT
  speed: string | null; // NUMERIC from database
  heading: string | null; // NUMERIC from database
  accuracy: string | null; // NUMERIC from database
  timestamp: Date;
  session_id: string | null;
  created_at: Date;
}

export interface TrackingSessionRow {
  id: string;
  vehicle_id: string;
  shipment_id: string | null;
  start_time: Date;
  end_time: Date | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}

// ============================================================================
// Validation Errors
// ============================================================================

export class LocationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocationValidationError';
  }
}

export class TrackingSessionNotFoundError extends Error {
  constructor(sessionId: string) {
    super(`Tracking session not found: ${sessionId}`);
    this.name = 'TrackingSessionNotFoundError';
  }
}

export class TrackingAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TrackingAuthorizationError';
  }
}

export class ActiveSessionExistsError extends Error {
  constructor(vehicleId: string) {
    super(`Vehicle ${vehicleId} already has an active tracking session`);
    this.name = 'ActiveSessionExistsError';
  }
}

