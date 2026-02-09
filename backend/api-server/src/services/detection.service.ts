/**
 * Detection Service
 * 
 * Handles geofence detection algorithms including circular and polygon geofences.
 * Detects entry/exit events and prevents duplicate event creation.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8
 */

import { pool } from '../config/database';
import { geofenceService } from './geofence.service';
import { websocketService } from './websocket.service';
import { eventBusService } from './eventBus.service';
import {
  Geofence,
  Point,
  CircularGeometry,
  PolygonGeometry
} from '../types/geofence.types';
import { VehicleLocation } from '../types/tracking.types';

// ============================================================================
// Geofence Event Types
// ============================================================================

export interface GeofenceEvent {
  id: string;
  geofenceId: string;
  vehicleId: string;
  eventType: 'entry' | 'exit';
  timestamp: Date;
  location: Point;
}

export interface GeofenceEventRow {
  id: string;
  geofence_id: string;
  vehicle_id: string;
  event_type: string;
  timestamp: Date;
  location: any; // PostGIS POINT
}

// ============================================================================
// Detection Service
// ============================================================================

export class DetectionService {
  
  // Earth radius in meters for Haversine calculation
  private readonly EARTH_RADIUS = 6371000;
  
  // ==========================================================================
  // Main Detection Method
  // ==========================================================================
  
  /**
   * Check all relevant geofences for a vehicle location
   * 
   * Requirements:
   * - 4.1: Check all active geofences for vehicle's shipment route
   */
  async checkGeofences(location: VehicleLocation): Promise<GeofenceEvent[]> {
    const events: GeofenceEvent[] = [];
    
    try {
      // Get all active geofences (TODO: filter by shipment route)
      const geofences = await geofenceService.listGeofences({ 
        includeDeleted: false 
      });
      
      // Check each geofence
      for (const geofence of geofences) {
        try {
          const isInside = this.isInsideGeofence(location.location, geofence);
          
          // Detect state change and create event if needed
          const event = await this.detectStateChange(
            location.vehicleId,
            geofence.id,
            isInside,
            location.location,
            location.timestamp
          );
          
          if (event) {
            events.push(event);
          }
        } catch (error) {
          // Log error but continue processing other geofences (Requirement 19.4)
          console.error(`Error checking geofence ${geofence.id}:`, error);
        }
      }
      
      return events;
    } catch (error) {
      console.error('Error in checkGeofences:', error);
      return events;
    }
  }
  
  // ==========================================================================
  // Geofence Detection Algorithms
  // ==========================================================================
  
  /**
   * Determine if a point is inside a geofence (circular or polygon)
   */
  private isInsideGeofence(point: Point, geofence: Geofence): boolean {
    if (geofence.geometry.type === 'circle') {
      return this.isInsideCircular(point, geofence.geometry as CircularGeometry);
    } else {
      return this.isInsidePolygon(point, geofence.geometry as PolygonGeometry);
    }
  }
  
  /**
   * Check if point is inside circular geofence using Haversine distance
   * 
   * Requirements:
   * - 4.2: Calculate distance using Haversine formula
   * - 4.3: Determine inside if distance <= radius
   */
  isInsideCircular(point: Point, geofence: CircularGeometry): boolean {
    const distance = this.haversineDistance(point, geofence.center);
    return distance <= geofence.radius;
  }
  
  /**
   * Check if point is inside polygon geofence using ray casting algorithm
   * 
   * Requirements:
   * - 4.4: Use point-in-polygon detection
   * 
   * Note: For production, PostGIS ST_Contains is preferred for accuracy.
   * This is a client-side fallback implementation.
   */
  isInsidePolygon(point: Point, geofence: PolygonGeometry): boolean {
    const polygon = geofence.coordinates;
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].longitude;
      const yi = polygon[i].latitude;
      const xj = polygon[j].longitude;
      const yj = polygon[j].latitude;
      
      const intersect = ((yi > point.latitude) !== (yj > point.latitude))
        && (point.longitude < (xj - xi) * (point.latitude - yi) / (yj - yi) + xi);
      
      if (intersect) {
        inside = !inside;
      }
    }
    
    return inside;
  }
  
  /**
   * Calculate distance between two points using Haversine formula
   * 
   * Requirements:
   * - 4.2: Haversine distance calculation for circular geofences
   * 
   * Formula accounts for Earth's curvature for accurate distance calculation.
   */
  haversineDistance(point1: Point, point2: Point): number {
    // Convert degrees to radians
    const φ1 = point1.latitude * Math.PI / 180;
    const φ2 = point2.latitude * Math.PI / 180;
    const Δφ = (point2.latitude - point1.latitude) * Math.PI / 180;
    const Δλ = (point2.longitude - point1.longitude) * Math.PI / 180;
    
    // Haversine formula
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    // Distance in meters
    return this.EARTH_RADIUS * c;
  }
  
  // ==========================================================================
  // State Change Detection and Event Creation
  // ==========================================================================
  
  /**
   * Detect state change and create geofence event if needed
   * 
   * Requirements:
   * - 4.5: Create entry event when vehicle enters
   * - 4.6: Create exit event when vehicle exits
   * - 4.8: Prevent duplicate events
   */
  async detectStateChange(
    vehicleId: string,
    geofenceId: string,
    isInside: boolean,
    location: Point,
    timestamp: Date
  ): Promise<GeofenceEvent | null> {
    // Get last event for this vehicle-geofence pair
    const lastEvent = await this.getLastEvent(vehicleId, geofenceId);
    
    // Determine current state based on last event
    let wasInside = false;
    if (lastEvent) {
      wasInside = lastEvent.eventType === 'entry';
    }
    
    // Check if state changed
    if (isInside === wasInside) {
      // No state change, no event needed
      return null;
    }
    
    // State changed, create event
    const eventType = isInside ? 'entry' : 'exit';
    return await this.createGeofenceEvent(
      geofenceId,
      vehicleId,
      eventType,
      location,
      timestamp
    );
  }
  
  /**
   * Get the last geofence event for a vehicle-geofence pair
   * 
   * Requirements:
   * - 4.8: Check last event to prevent duplicates
   */
  private async getLastEvent(
    vehicleId: string,
    geofenceId: string
  ): Promise<GeofenceEvent | null> {
    const query = `
      SELECT 
        id,
        geofence_id,
        vehicle_id,
        event_type,
        timestamp,
        ST_X(location) as longitude,
        ST_Y(location) as latitude
      FROM tracking.geofence_events
      WHERE vehicle_id = $1 AND geofence_id = $2
      ORDER BY timestamp DESC
      LIMIT 1
    `;
    
    const result = await pool.query(query, [vehicleId, geofenceId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToGeofenceEvent(result.rows[0]);
  }
  
  /**
   * Create a new geofence event
   * 
   * Requirements:
   * - 4.5: Create entry event
   * - 4.6: Create exit event
   */
  private async createGeofenceEvent(
    geofenceId: string,
    vehicleId: string,
    eventType: 'entry' | 'exit',
    location: Point,
    timestamp: Date
  ): Promise<GeofenceEvent> {
    const query = `
      INSERT INTO tracking.geofence_events (
        geofence_id,
        vehicle_id,
        event_type,
        timestamp,
        location
      ) VALUES (
        $1,
        $2,
        $3,
        $4,
        ST_SetSRID(ST_MakePoint($5, $6), 4326)
      )
      RETURNING 
        id,
        geofence_id,
        vehicle_id,
        event_type,
        timestamp,
        ST_X(location) as longitude,
        ST_Y(location) as latitude
    `;
    
    const values = [
      geofenceId,
      vehicleId,
      eventType,
      timestamp,
      location.longitude,
      location.latitude
    ];
    
    const result = await pool.query(query, values);
    
    const event = this.mapRowToGeofenceEvent(result.rows[0]);
    
    // Get geofence details for broadcasting and event bus
    const geofence = await geofenceService.getGeofence(geofenceId);
    
    if (geofence) {
      // Broadcast geofence event via WebSocket
      websocketService.broadcastGeofenceEvent({
        eventId: event.id,
        geofenceId: event.geofenceId,
        geofenceName: geofence.name,
        vehicleId: event.vehicleId,
        eventType: event.eventType,
        timestamp: event.timestamp,
        location: event.location
      });
      
      // Publish to event bus for alert processing (Requirement 4.7)
      // Get shipment ID for the vehicle
      const shipmentQuery = `
        SELECT shipment_id
        FROM tracking.tracking_sessions
        WHERE vehicle_id = $1
          AND status = 'active'
        ORDER BY start_time DESC
        LIMIT 1
      `;
      const shipmentResult = await pool.query(shipmentQuery, [vehicleId]);
      const shipmentId = shipmentResult.rows.length > 0 ? shipmentResult.rows[0].shipment_id : null;
      
      // Publish appropriate event based on entry/exit
      if (event.eventType === 'entry') {
        eventBusService.publishGeofenceEntry({
          geofenceEventId: event.id,
          geofenceId: event.geofenceId,
          geofenceName: geofence.name,
          geofenceType: geofence.type,
          vehicleId: event.vehicleId,
          shipmentId,
          location: event.location,
          timestamp: event.timestamp
        });
      } else {
        eventBusService.publishGeofenceExit({
          geofenceEventId: event.id,
          geofenceId: event.geofenceId,
          geofenceName: geofence.name,
          geofenceType: geofence.type,
          vehicleId: event.vehicleId,
          shipmentId,
          location: event.location,
          timestamp: event.timestamp
        });
      }
    }
    
    return event;
  }
  
  /**
   * Check if point is inside polygon using PostGIS ST_Contains
   * 
   * This is the preferred method for production use as it's more accurate
   * than the ray casting algorithm.
   * 
   * Requirements:
   * - 4.4: Use PostGIS ST_Contains for polygon detection
   */
  async isInsidePolygonPostGIS(
    point: Point,
    geofenceId: string
  ): Promise<boolean> {
    const query = `
      SELECT ST_Contains(
        geometry,
        ST_SetSRID(ST_MakePoint($1, $2), 4326)
      ) AS is_inside
      FROM tracking.geofences
      WHERE id = $3
    `;
    
    const result = await pool.query(query, [
      point.longitude,
      point.latitude,
      geofenceId
    ]);
    
    return result.rows[0]?.is_inside || false;
  }
  
  // ==========================================================================
  // Database Mapping Methods
  // ==========================================================================
  
  /**
   * Map database row to GeofenceEvent entity
   */
  private mapRowToGeofenceEvent(row: any): GeofenceEvent {
    return {
      id: row.id,
      geofenceId: row.geofence_id,
      vehicleId: row.vehicle_id,
      eventType: row.event_type as 'entry' | 'exit',
      timestamp: row.timestamp,
      location: {
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude)
      }
    };
  }
}

// Export singleton instance
export const detectionService = new DetectionService();

