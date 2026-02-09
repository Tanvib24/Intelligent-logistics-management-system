/**
 * Tracking Service
 * 
 * Handles vehicle location updates, tracking sessions, and real-time location data.
 * Integrates with Redis for caching and PostgreSQL for persistence.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 14.1, 14.4, 14.5
 */

import { pool } from '../config/database';
import { cacheService } from './cache.service';
import { websocketService } from './websocket.service';
import { processLocationUpdate } from './geofenceDetection.service';
import { eventBus } from './eventBus.service';
import {
  LocationUpdate,
  VehicleLocation,
  TrackingSession,
  ShipmentTrackingData,
  SessionStatus,
  TrackingSessionRow,
  LocationValidationError,
  TrackingSessionNotFoundError,
  ActiveSessionExistsError
} from '../types/tracking.types';

export class TrackingService {
  
  // Redis cache TTL for location data (5 minutes)
  private readonly LOCATION_CACHE_TTL = 300;
  
  // ==========================================================================
  // Update Location
  // ==========================================================================
  
  /**
   * Update vehicle location with coordinate validation
   * 
   * Requirements:
   * - 3.1: Validate driver authorization (handled by controller)
   * - 3.2: Validate latitude (-90 to 90)
   * - 3.3: Validate longitude (-180 to 180)
   * - 3.4: Store in database with timestamp
   * - 3.5: Cache in Redis with 5-minute TTL
   */
  async updateLocation(data: LocationUpdate): Promise<VehicleLocation> {
    // Validate coordinates
    this.validateCoordinates(data.latitude, data.longitude);
    
    // Get active session for vehicle
    const activeSession = await this.getActiveSession(data.vehicleId);
    
    // Use provided timestamp or current time
    const timestamp = data.timestamp || new Date();
    
    // Insert location into database
    const query = `
      INSERT INTO tracking.vehicle_locations (
        vehicle_id,
        location,
        speed,
        heading,
        accuracy,
        timestamp,
        session_id
      ) VALUES (
        $1,
        ST_SetSRID(ST_MakePoint($2, $3), 4326),
        $4,
        $5,
        $6,
        $7,
        $8
      )
      RETURNING 
        id,
        vehicle_id,
        ST_X(location) as longitude,
        ST_Y(location) as latitude,
        speed,
        heading,
        accuracy,
        timestamp,
        session_id,
        created_at
    `;
    
    const values = [
      data.vehicleId,
      data.longitude,
      data.latitude,
      data.speed || null,
      data.heading || null,
      data.accuracy || null,
      timestamp,
      activeSession?.id || null
    ];
    
    const result = await pool.query(query, values);
    const location = this.mapRowToVehicleLocation(result.rows[0]);
    
    // Cache in Redis (Requirement 3.5)
    await this.cacheLocation(location);
    
    // Broadcast location update via WebSocket (Requirement 3.6)
    websocketService.broadcastLocationUpdate({
      vehicleId: location.vehicleId,
      location: {
        latitude: location.location.latitude,
        longitude: location.location.longitude
      },
      speed: location.speed,
      heading: location.heading,
      timestamp: location.timestamp
    });
    
    // PHASE-1 GEOFENCING: Process location for geofence detection
    await this.processGeofenceDetection(data.vehicleId, location);
    
    return location;
  }
  
  // ==========================================================================
  // Get Current Location
  // ==========================================================================
  
  /**
   * Get current vehicle location with Redis caching
   * 
   * Requirements:
   * - 14.4: Use Redis cache for fast retrieval
   * - 14.5: Fall back to database if cache miss
   */
  async getCurrentLocation(vehicleId: string): Promise<VehicleLocation | null> {
    // Try cache first
    const cached = await this.getCachedLocation(vehicleId);
    if (cached) {
      return cached;
    }
    
    // Fall back to database
    const query = `
      SELECT 
        id,
        vehicle_id,
        ST_X(location) as longitude,
        ST_Y(location) as latitude,
        speed,
        heading,
        accuracy,
        timestamp,
        session_id,
        created_at
      FROM tracking.vehicle_locations
      WHERE vehicle_id = $1
      ORDER BY timestamp DESC
      LIMIT 1
    `;
    
    const result = await pool.query(query, [vehicleId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const location = this.mapRowToVehicleLocation(result.rows[0]);
    
    // Cache for future requests
    await this.cacheLocation(location);
    
    return location;
  }
  
  // ==========================================================================
  // Get Shipment Tracking
  // ==========================================================================
  
  /**
   * Get tracking data for a shipment
   */
  async getShipmentTracking(shipmentId: string): Promise<ShipmentTrackingData> {
    // Get shipment details including vehicle assignment
    const shipmentQuery = `
      SELECT vehicle_id
      FROM core.shipments
      WHERE id = $1
    `;
    
    const shipmentResult = await pool.query(shipmentQuery, [shipmentId]);
    
    if (shipmentResult.rows.length === 0) {
      throw new Error(`Shipment not found: ${shipmentId}`);
    }
    
    const vehicleId = shipmentResult.rows[0].vehicle_id;
    
    // Get current location if vehicle assigned
    let currentLocation: VehicleLocation | null = null;
    if (vehicleId) {
      currentLocation = await this.getCurrentLocation(vehicleId);
    }
    
    // Get active session
    const session = vehicleId ? await this.getActiveSession(vehicleId) : null;
    
    return {
      shipmentId,
      vehicleId: vehicleId || null,
      currentLocation,
      lastUpdate: currentLocation?.timestamp || null,
      session
    };
  }
  
  // ==========================================================================
  // Session Management
  // ==========================================================================
  
  /**
   * Start a new tracking session
   * 
   * Requirements:
   * - 14.1: Create session on shipment transit
   * - 14.7: Prevent multiple active sessions per vehicle
   */
  async startSession(vehicleId: string, shipmentId: string): Promise<TrackingSession> {
    // Check for existing active session
    const existingSession = await this.getActiveSession(vehicleId);
    
    if (existingSession) {
      throw new ActiveSessionExistsError(vehicleId);
    }
    
    // Create new session
    const query = `
      INSERT INTO tracking.tracking_sessions (
        vehicle_id,
        shipment_id,
        start_time,
        status
      ) VALUES ($1, $2, CURRENT_TIMESTAMP, $3)
      RETURNING *
    `;
    
    const values = [vehicleId, shipmentId, SessionStatus.ACTIVE];
    
    const result = await pool.query(query, values);
    
    return this.mapRowToTrackingSession(result.rows[0]);
  }
  
  /**
   * End a tracking session
   * 
   * Requirements:
   * - 14.4: Close session on shipment completion
   * - 14.5: Set end_time timestamp
   */
  async endSession(sessionId: string): Promise<void> {
    const query = `
      UPDATE tracking.tracking_sessions
      SET 
        end_time = CURRENT_TIMESTAMP,
        status = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND status = $3
    `;
    
    const result = await pool.query(query, [
      SessionStatus.COMPLETED,
      sessionId,
      SessionStatus.ACTIVE
    ]);
    
    if (result.rowCount === 0) {
      throw new TrackingSessionNotFoundError(sessionId);
    }
  }
  
  /**
   * Get active session for a vehicle
   */
  async getActiveSession(vehicleId: string): Promise<TrackingSession | null> {
    const query = `
      SELECT *
      FROM tracking.tracking_sessions
      WHERE vehicle_id = $1 AND status = $2
      ORDER BY start_time DESC
      LIMIT 1
    `;
    
    const result = await pool.query(query, [vehicleId, SessionStatus.ACTIVE]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToTrackingSession(result.rows[0]);
  }
  
  /**
   * Get session by ID
   */
  async getSession(sessionId: string): Promise<TrackingSession | null> {
    const query = `
      SELECT *
      FROM tracking.tracking_sessions
      WHERE id = $1
    `;
    
    const result = await pool.query(query, [sessionId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToTrackingSession(result.rows[0]);
  }
  
  // ==========================================================================
  // Geofence Detection Integration (Phase-1)
  // ==========================================================================
  
  /**
   * Process geofence detection for vehicle location update
   * Gets vehicle details and calls geofence detection service
   */
  private async processGeofenceDetection(vehicleId: string, location: VehicleLocation): Promise<void> {
    try {
      // Get vehicle details for restriction checking
      const vehicleQuery = `
        SELECT 
          v.id as vehicle_id,
          v.vehicle_type,
          v.capacity_kg as vehicle_weight_kg,
          v.registration_number,
          s.id as shipment_id
        FROM core.vehicles v
        LEFT JOIN core.shipments s ON s.vehicle_id = v.id AND s.status IN ('IN_TRANSIT', 'DELAYED')
        WHERE v.id = $1
        LIMIT 1
      `;
      
      const vehicleResult = await pool.query(vehicleQuery, [vehicleId]);
      
      if (vehicleResult.rows.length === 0) {
        console.warn(`[TrackingService] Vehicle not found for geofence detection: ${vehicleId}`);
        return;
      }
      
      const vehicle = vehicleResult.rows[0];
      
      // Prepare vehicle state for geofence detection
      const vehicleState = {
        vehicle_id: vehicleId,
        shipment_id: vehicle.shipment_id || undefined,
        current_location: {
          lat: location.location.latitude,
          lng: location.location.longitude
        },
        speed_kmph: location.speed || undefined,
        vehicle_type: vehicle.vehicle_type || undefined,
        vehicle_height_meters: undefined, // Not stored in current schema
        vehicle_weight_kg: vehicle.vehicle_weight_kg || undefined,
        timestamp: location.timestamp
      };
      
      // Call geofence detection service
      processLocationUpdate(vehicleState);
      
      // Emit TruckLocationUpdated event for Monitoring Agent
      eventBus.emit('TruckLocationUpdated', {
        eventId: `TRUCK_LOC_${Date.now()}_${vehicleId}`,
        eventType: 'TruckLocationUpdated',
        timestamp: new Date().toISOString(),
        actor: {
          userId: 'system',
          role: 'System'
        },
        payload: {
          shipmentId: vehicle.shipment_id || 'unknown',
          driverId: 'unknown', // Would need to join with drivers table
          currentLocation: {
            latitude: location.location.latitude,
            longitude: location.location.longitude,
            timestamp: location.timestamp.toISOString(),
            speed: location.speed || undefined,
            heading: location.heading || undefined
          },
          distanceRemaining: undefined, // Would need route calculation
          estimatedTimeRemaining: undefined // Would need route calculation
        }
      });
      
    } catch (error) {
      console.error(`[TrackingService] Error in geofence detection:`, error);
      // Don't throw - geofence detection failure shouldn't break location updates
    }
  }
  
  // ==========================================================================
  // Validation Methods
  // ==========================================================================
  
  /**
   * Validate coordinates
   * 
   * Requirements:
   * - 3.2: Latitude between -90 and 90
   * - 3.3: Longitude between -180 and 180
   */
  private validateCoordinates(latitude: number, longitude: number): void {
    if (latitude < -90 || latitude > 90) {
      throw new LocationValidationError(
        `Latitude must be between -90 and 90 degrees, got ${latitude}`
      );
    }
    
    if (longitude < -180 || longitude > 180) {
      throw new LocationValidationError(
        `Longitude must be between -180 and 180 degrees, got ${longitude}`
      );
    }
  }
  
  // ==========================================================================
  // Redis Caching Methods
  // ==========================================================================
  
  /**
   * Cache location in Redis
   * Requirement 3.5: Cache with 5-minute TTL
   */
  private async cacheLocation(location: VehicleLocation): Promise<void> {
    const key = `vehicle:location:${location.vehicleId}`;
    const value = {
      latitude: location.location.latitude,
      longitude: location.location.longitude,
      speed: location.speed,
      heading: location.heading,
      accuracy: location.accuracy,
      timestamp: location.timestamp.toISOString()
    };
    
    await cacheService.set(key, value, this.LOCATION_CACHE_TTL);
  }
  
  /**
   * Get cached location from Redis
   */
  private async getCachedLocation(vehicleId: string): Promise<VehicleLocation | null> {
    const key = `vehicle:location:${vehicleId}`;
    const cached = await cacheService.get<any>(key);
    
    if (!cached) {
      return null;
    }
    
    try {
      // Cache service already parses JSON, so cached is an object
      const data = cached;
      
      // Return cached location (without full database fields)
      return {
        id: '', // Not available in cache
        vehicleId,
        location: {
          latitude: data.latitude,
          longitude: data.longitude
        },
        speed: data.speed,
        heading: data.heading,
        accuracy: data.accuracy,
        timestamp: new Date(data.timestamp),
        sessionId: null // Not available in cache
      };
    } catch (error) {
      // Invalid cache data, return null
      return null;
    }
  }
  
  // ==========================================================================
  // Database Mapping Methods
  // ==========================================================================
  
  /**
   * Map database row to VehicleLocation entity
   */
  private mapRowToVehicleLocation(row: any): VehicleLocation {
    return {
      id: row.id,
      vehicleId: row.vehicle_id,
      location: {
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude)
      },
      speed: row.speed ? parseFloat(row.speed) : null,
      heading: row.heading ? parseFloat(row.heading) : null,
      accuracy: row.accuracy ? parseFloat(row.accuracy) : null,
      timestamp: row.timestamp,
      sessionId: row.session_id
    };
  }
  
  /**
   * Map database row to TrackingSession entity
   */
  private mapRowToTrackingSession(row: TrackingSessionRow): TrackingSession {
    return {
      id: row.id,
      vehicleId: row.vehicle_id,
      shipmentId: row.shipment_id,
      startTime: row.start_time,
      endTime: row.end_time,
      status: row.status as SessionStatus,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

// Export singleton instance
export const trackingService = new TrackingService();

