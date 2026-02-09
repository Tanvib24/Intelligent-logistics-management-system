/**
 * Analytics Service
 * 
 * Handles trip analytics, route history, and heatmap generation
 * 
 * Requirements: 6.2, 6.3, 6.4, 6.5, 6.7, 15.2
 */

import { pool } from '../config/database';
import { Point } from '../types/geofence.types';

// ============================================================================
// Analytics Types
// ============================================================================

export interface TripSummary {
  sessionId: string;
  vehicleId: string;
  shipmentId: string | null;
  startTime: Date;
  endTime: Date | null;
  totalDistance: number; // meters
  duration: number; // seconds
  averageSpeed: number; // km/h
  geofencesVisited: GeofenceVisit[];
}

export interface GeofenceVisit {
  geofenceId: string;
  geofenceName: string;
  geofenceType: string;
  entryTime: Date;
  exitTime: Date | null;
  duration: number; // seconds
}

export interface RouteHistory {
  sessionId: string;
  vehicleId: string;
  locations: RoutePoint[];
  geofenceEvents: RouteGeofenceEvent[];
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  speed: number | null;
  timestamp: Date;
}

export interface RouteGeofenceEvent {
  geofenceId: string;
  geofenceName: string;
  eventType: 'entry' | 'exit';
  timestamp: Date;
  location: Point;
}

export interface HeatmapData {
  gridSize: number;
  cells: HeatmapCell[];
}

export interface HeatmapCell {
  latitude: number;
  longitude: number;
  count: number;
  intensity: number; // 0-1 normalized
}

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// ============================================================================
// Analytics Service
// ============================================================================

export class AnalyticsService {
  
  // Earth radius in meters for Haversine calculation
  private readonly EARTH_RADIUS = 6371000;
  
  // ==========================================================================
  // Trip Summary
  // ==========================================================================
  
  /**
   * Get trip summary with distance, duration, speed, and geofences visited
   * 
   * Requirements:
   * - 6.2: Calculate total distance
   * - 6.3: Calculate trip duration
   * - 6.4: Calculate average speed
   * - 6.5: List geofences visited
   */
  async getTripSummary(sessionId: string): Promise<TripSummary> {
    // Get session details
    const sessionQuery = `
      SELECT 
        id,
        vehicle_id,
        shipment_id,
        start_time,
        end_time,
        status
      FROM tracking.tracking_sessions
      WHERE id = $1
    `;
    
    const sessionResult = await pool.query(sessionQuery, [sessionId]);
    
    if (sessionResult.rows.length === 0) {
      throw new Error(`Session not found: ${sessionId}`);
    }
    
    const session = sessionResult.rows[0];
    
    // Get all location points for this session
    const locationsQuery = `
      SELECT 
        ST_X(location) as longitude,
        ST_Y(location) as latitude,
        speed,
        timestamp
      FROM tracking.vehicle_locations
      WHERE session_id = $1
      ORDER BY timestamp ASC
    `;
    
    const locationsResult = await pool.query(locationsQuery, [sessionId]);
    const locations = locationsResult.rows;
    
    // Calculate total distance
    const totalDistance = this.calculateTripDistance(locations);
    
    // Calculate duration
    const duration = this.calculateDuration(session.start_time, session.end_time);
    
    // Calculate average speed
    const averageSpeed = this.calculateAverageSpeed(totalDistance, duration);
    
    // Get geofences visited
    const geofencesVisited = await this.getGeofencesVisited(session.vehicle_id, sessionId);
    
    return {
      sessionId: session.id,
      vehicleId: session.vehicle_id,
      shipmentId: session.shipment_id,
      startTime: session.start_time,
      endTime: session.end_time,
      totalDistance,
      duration,
      averageSpeed,
      geofencesVisited
    };
  }
  
  /**
   * Calculate total trip distance using Haversine formula
   * 
   * Requirement 6.2: Sum distances between consecutive location points
   */
  private calculateTripDistance(locations: any[]): number {
    if (locations.length < 2) {
      return 0;
    }
    
    let totalDistance = 0;
    
    for (let i = 1; i < locations.length; i++) {
      const point1: Point = {
        latitude: parseFloat(locations[i - 1].latitude),
        longitude: parseFloat(locations[i - 1].longitude)
      };
      const point2: Point = {
        latitude: parseFloat(locations[i].latitude),
        longitude: parseFloat(locations[i].longitude)
      };
      
      totalDistance += this.haversineDistance(point1, point2);
    }
    
    return totalDistance;
  }
  
  /**
   * Calculate Haversine distance between two points
   */
  private haversineDistance(point1: Point, point2: Point): number {
    const φ1 = point1.latitude * Math.PI / 180;
    const φ2 = point2.latitude * Math.PI / 180;
    const Δφ = (point2.latitude - point1.latitude) * Math.PI / 180;
    const Δλ = (point2.longitude - point1.longitude) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return this.EARTH_RADIUS * c;
  }
  
  /**
   * Calculate trip duration in seconds
   * 
   * Requirement 6.3: Duration from start to end time
   */
  private calculateDuration(startTime: Date, endTime: Date | null): number {
    if (!endTime) {
      // Session still active, use current time
      endTime = new Date();
    }
    
    const durationMs = endTime.getTime() - startTime.getTime();
    return Math.floor(durationMs / 1000); // Convert to seconds
  }
  
  /**
   * Calculate average speed in km/h
   * 
   * Requirement 6.4: Average speed from distance and duration
   */
  private calculateAverageSpeed(distanceMeters: number, durationSeconds: number): number {
    if (durationSeconds === 0) {
      return 0;
    }
    
    // Convert meters to kilometers and seconds to hours
    const distanceKm = distanceMeters / 1000;
    const durationHours = durationSeconds / 3600;
    
    return distanceKm / durationHours;
  }
  
  /**
   * Get all geofences visited during a session
   * 
   * Requirement 6.5: List geofences with entry/exit times
   */
  private async getGeofencesVisited(vehicleId: string, sessionId: string): Promise<GeofenceVisit[]> {
    const query = `
      SELECT 
        ge.geofence_id,
        g.name as geofence_name,
        g.type as geofence_type,
        ge.event_type,
        ge.timestamp
      FROM tracking.geofence_events ge
      JOIN tracking.geofences g ON ge.geofence_id = g.id
      JOIN tracking.vehicle_locations vl ON ge.vehicle_id = vl.vehicle_id 
        AND ge.timestamp >= vl.timestamp - INTERVAL '1 second'
        AND ge.timestamp <= vl.timestamp + INTERVAL '1 second'
      WHERE ge.vehicle_id = $1
        AND vl.session_id = $2
      ORDER BY ge.timestamp ASC
    `;
    
    const result = await pool.query(query, [vehicleId, sessionId]);
    
    // Group events by geofence
    const geofenceMap = new Map<string, GeofenceVisit>();
    
    for (const row of result.rows) {
      const geofenceId = row.geofence_id;
      
      if (row.event_type === 'entry') {
        geofenceMap.set(geofenceId, {
          geofenceId,
          geofenceName: row.geofence_name,
          geofenceType: row.geofence_type,
          entryTime: row.timestamp,
          exitTime: null,
          duration: 0
        });
      } else if (row.event_type === 'exit') {
        const visit = geofenceMap.get(geofenceId);
        if (visit) {
          visit.exitTime = row.timestamp;
          visit.duration = Math.floor(
            (row.timestamp.getTime() - visit.entryTime.getTime()) / 1000
          );
        }
      }
    }
    
    return Array.from(geofenceMap.values());
  }
  
  // ==========================================================================
  // Route History
  // ==========================================================================
  
  /**
   * Get route history for a vehicle
   * 
   * Requirement 15.2: Retrieve all location points in chronological order
   */
  async getRouteHistory(vehicleId: string, dateRange: DateRange): Promise<RouteHistory[]> {
    // Get all sessions in date range
    const sessionsQuery = `
      SELECT id
      FROM tracking.tracking_sessions
      WHERE vehicle_id = $1
        AND start_time >= $2
        AND start_time <= $3
      ORDER BY start_time ASC
    `;
    
    const sessionsResult = await pool.query(sessionsQuery, [
      vehicleId,
      dateRange.startDate,
      dateRange.endDate
    ]);
    
    const routes: RouteHistory[] = [];
    
    for (const session of sessionsResult.rows) {
      const sessionId = session.id;
      
      // Get location points
      const locationsQuery = `
        SELECT 
          ST_X(location) as longitude,
          ST_Y(location) as latitude,
          speed,
          timestamp
        FROM tracking.vehicle_locations
        WHERE session_id = $1
        ORDER BY timestamp ASC
      `;
      
      const locationsResult = await pool.query(locationsQuery, [sessionId]);
      
      const locations: RoutePoint[] = locationsResult.rows.map(row => ({
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        speed: row.speed ? parseFloat(row.speed) : null,
        timestamp: row.timestamp
      }));
      
      // Get geofence events
      const eventsQuery = `
        SELECT 
          ge.geofence_id,
          g.name as geofence_name,
          ge.event_type,
          ge.timestamp,
          ST_X(ge.location) as longitude,
          ST_Y(ge.location) as latitude
        FROM tracking.geofence_events ge
        JOIN tracking.geofences g ON ge.geofence_id = g.id
        JOIN tracking.vehicle_locations vl ON ge.vehicle_id = vl.vehicle_id
        WHERE ge.vehicle_id = $1
          AND vl.session_id = $2
        ORDER BY ge.timestamp ASC
      `;
      
      const eventsResult = await pool.query(eventsQuery, [vehicleId, sessionId]);
      
      const geofenceEvents: RouteGeofenceEvent[] = eventsResult.rows.map(row => ({
        geofenceId: row.geofence_id,
        geofenceName: row.geofence_name,
        eventType: row.event_type,
        timestamp: row.timestamp,
        location: {
          latitude: parseFloat(row.latitude),
          longitude: parseFloat(row.longitude)
        }
      }));
      
      routes.push({
        sessionId,
        vehicleId,
        locations,
        geofenceEvents
      });
    }
    
    return routes;
  }
  
  // ==========================================================================
  // Heatmap Generation
  // ==========================================================================
  
  /**
   * Generate heatmap data for location density
   * 
   * Requirement 6.7: Aggregate location points into geographic grid cells
   */
  async getHeatmapData(
    dateRange: DateRange,
    vehicleId?: string,
    gridSize: number = 0.01 // ~1km grid cells
  ): Promise<HeatmapData> {
    let query = `
      SELECT 
        FLOOR(ST_X(location) / $1) * $1 as grid_lon,
        FLOOR(ST_Y(location) / $1) * $1 as grid_lat,
        COUNT(*) as count
      FROM tracking.vehicle_locations
      WHERE timestamp >= $2 AND timestamp <= $3
    `;
    
    const params: any[] = [gridSize, dateRange.startDate, dateRange.endDate];
    
    if (vehicleId) {
      query += ` AND vehicle_id = $4`;
      params.push(vehicleId);
    }
    
    query += `
      GROUP BY grid_lon, grid_lat
      ORDER BY count DESC
    `;
    
    const result = await pool.query(query, params);
    
    // Find max count for normalization
    const maxCount = result.rows.length > 0 ? result.rows[0].count : 1;
    
    const cells: HeatmapCell[] = result.rows.map(row => ({
      latitude: parseFloat(row.grid_lat),
      longitude: parseFloat(row.grid_lon),
      count: parseInt(row.count),
      intensity: parseInt(row.count) / maxCount
    }));
    
    return {
      gridSize,
      cells
    };
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();

