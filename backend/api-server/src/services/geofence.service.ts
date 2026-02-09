/**
 * Geofence Service
 * 
 * Handles CRUD operations for geofences with geometry validation,
 * authorization checks, and soft delete support.
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7
 */

import { pool } from '../config/database';
import {
  Geofence,
  GeofenceType,
  CreateGeofenceDTO,
  UpdateGeofenceDTO,
  GeofenceFilters,
  GeofenceRow,
  Geometry,
  CircularGeometry,
  PolygonGeometry,
  Point,
  GeofenceValidationError,
  GeofenceNotFoundError,
  GeofenceAuthorizationError
} from '../types/geofence.types';

export class GeofenceService {
  
  // ==========================================================================
  // Create Geofence
  // ==========================================================================
  
  /**
   * Create a new geofence with geometry validation
   * 
   * Requirements:
   * - 2.1: Validate geometry type (circular or polygon)
   * - 2.2: Validate circular radius (50-2000m)
   * - 2.3: Validate polygon (min 3 vertices, closed shape)
   * - 2.4: Validate geofence type enumeration
   * - 2.5: Associate with creating user
   */
  async createGeofence(data: CreateGeofenceDTO, userId: string): Promise<Geofence> {
    // Validate geometry
    this.validateGeometry(data.geometry);
    
    // Validate geofence type
    this.validateGeofenceType(data.type);
    
    // Prepare geometry for PostGIS
    const { geometrySQL, radius } = this.prepareGeometryForDB(data.geometry);
    
    // Insert into database
    const query = `
      INSERT INTO tracking.geofences (
        name,
        type,
        geometry,
        radius,
        metadata,
        created_by
      ) VALUES ($1, $2, ${geometrySQL}, $3, $4, $5)
      RETURNING *
    `;
    
    const values = [
      data.name,
      data.type,
      radius,
      JSON.stringify(data.metadata || {}),
      userId
    ];
    
    const result = await pool.query(query, values);
    
    return this.mapRowToGeofence(result.rows[0]);
  }
  
  // ==========================================================================
  // Get Geofence
  // ==========================================================================
  
  /**
   * Get a single geofence by ID
   */
  async getGeofence(id: string): Promise<Geofence | null> {
    const query = `
      SELECT 
        id,
        name,
        type,
        ST_AsGeoJSON(geometry) as geometry_json,
        radius,
        metadata,
        created_by,
        created_at,
        updated_at,
        deleted_at
      FROM tracking.geofences
      WHERE id = $1 AND deleted_at IS NULL
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToGeofence(result.rows[0]);
  }
  
  // ==========================================================================
  // List Geofences
  // ==========================================================================
  
  /**
   * List geofences with optional filtering
   */
  async listGeofences(filters: GeofenceFilters = {}): Promise<Geofence[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    
    // Filter by type
    if (filters.type) {
      conditions.push(`type = $${paramIndex++}`);
      values.push(filters.type);
    }
    
    // Filter by creator
    if (filters.createdBy) {
      conditions.push(`created_by = $${paramIndex++}`);
      values.push(filters.createdBy);
    }
    
    // Filter deleted
    if (!filters.includeDeleted) {
      conditions.push('deleted_at IS NULL');
    }
    
    const whereClause = conditions.length > 0 
      ? `WHERE ${conditions.join(' AND ')}`
      : '';
    
    const query = `
      SELECT 
        id,
        name,
        type,
        ST_AsGeoJSON(geometry) as geometry_json,
        radius,
        metadata,
        created_by,
        created_at,
        updated_at,
        deleted_at
      FROM tracking.geofences
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex++}
      OFFSET $${paramIndex++}
    `;
    
    values.push(filters.limit || 100);
    values.push(filters.offset || 0);
    
    const result = await pool.query(query, values);
    
    return result.rows.map(row => this.mapRowToGeofence(row));
  }
  
  // ==========================================================================
  // Update Geofence
  // ==========================================================================
  
  /**
   * Update a geofence with authorization check
   * 
   * Requirements:
   * - 2.6: Validate user has permission to modify
   */
  async updateGeofence(
    id: string,
    data: UpdateGeofenceDTO,
    userId: string,
    userRole: string
  ): Promise<Geofence> {
    // Get existing geofence
    const existing = await this.getGeofence(id);
    
    if (!existing) {
      throw new GeofenceNotFoundError(id);
    }
    
    // Check authorization (Admin or owner)
    if (userRole !== 'Admin' && userRole !== 'Super_Admin' && existing.createdBy !== userId) {
      throw new GeofenceAuthorizationError(
        'You do not have permission to modify this geofence'
      );
    }
    
    // Validate updates
    if (data.geometry) {
      this.validateGeometry(data.geometry);
    }
    
    if (data.type) {
      this.validateGeofenceType(data.type);
    }
    
    // Build update query
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    
    if (data.name) {
      updates.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    
    if (data.type) {
      updates.push(`type = $${paramIndex++}`);
      values.push(data.type);
    }
    
    if (data.geometry) {
      const { geometrySQL, radius } = this.prepareGeometryForDB(data.geometry);
      updates.push(`geometry = ${geometrySQL}`);
      updates.push(`radius = $${paramIndex++}`);
      values.push(radius);
    }
    
    if (data.metadata) {
      updates.push(`metadata = $${paramIndex++}`);
      values.push(JSON.stringify(data.metadata));
    }
    
    if (updates.length === 0) {
      return existing;
    }
    
    values.push(id);
    
    const query = `
      UPDATE tracking.geofences
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    
    return this.mapRowToGeofence(result.rows[0]);
  }
  
  // ==========================================================================
  // Delete Geofence (Soft Delete)
  // ==========================================================================
  
  /**
   * Soft delete a geofence
   * 
   * Requirements:
   * - 2.7: Soft delete and retain historical events
   */
  async deleteGeofence(id: string, userId: string, userRole: string): Promise<void> {
    // Get existing geofence
    const existing = await this.getGeofence(id);
    
    if (!existing) {
      throw new GeofenceNotFoundError(id);
    }
    
    // Check authorization (Admin or owner)
    if (userRole !== 'Admin' && userRole !== 'Super_Admin' && existing.createdBy !== userId) {
      throw new GeofenceAuthorizationError(
        'You do not have permission to delete this geofence'
      );
    }
    
    // Soft delete
    const query = `
      UPDATE tracking.geofences
      SET deleted_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    
    await pool.query(query, [id]);
  }
  
  // ==========================================================================
  // Get Geofences for Route
  // ==========================================================================
  
  /**
   * Get all geofences relevant to a shipment route
   */
  async getGeofencesForRoute(shipmentId: string): Promise<Geofence[]> {
    // For now, return all active geofences
    // TODO: Filter by shipment route (warehouse, buyer location, etc.)
    return this.listGeofences({ includeDeleted: false });
  }
  
  // ==========================================================================
  // Validation Methods
  // ==========================================================================
  
  /**
   * Validate geometry type and constraints
   * 
   * Requirements:
   * - 2.1: Geometry must be circular or polygon
   * - 2.2: Circular radius 50-2000m
   * - 2.3: Polygon min 3 vertices, closed shape
   */
  private validateGeometry(geometry: Geometry): void {
    if (geometry.type === 'circle') {
      this.validateCircularGeometry(geometry as CircularGeometry);
    } else if (geometry.type === 'polygon') {
      this.validatePolygonGeometry(geometry as PolygonGeometry);
    } else {
      throw new GeofenceValidationError(
        'Geometry type must be either "circle" or "polygon"'
      );
    }
  }
  
  /**
   * Validate circular geofence
   * Requirement 2.2: Radius between 50 and 2000 meters
   */
  private validateCircularGeometry(geometry: CircularGeometry): void {
    // Validate center coordinates
    this.validatePoint(geometry.center);
    
    // Validate radius
    if (geometry.radius < 50 || geometry.radius > 2000) {
      throw new GeofenceValidationError(
        'Circular geofence radius must be between 50 and 2000 meters'
      );
    }
  }
  
  /**
   * Validate polygon geofence
   * Requirement 2.3: Min 3 vertices, valid closed shape
   */
  private validatePolygonGeometry(geometry: PolygonGeometry): void {
    // Validate minimum vertices
    if (geometry.coordinates.length < 3) {
      throw new GeofenceValidationError(
        'Polygon geofence must have at least 3 vertices'
      );
    }
    
    // Validate each point
    geometry.coordinates.forEach((point, index) => {
      try {
        this.validatePoint(point);
      } catch (err) {
        const error = err as Error;
        throw new GeofenceValidationError(
          `Invalid coordinates at vertex ${index + 1}: ${error.message}`
        );
      }
    });
    
    // Check if polygon is closed (first and last points should be same or close)
    const first = geometry.coordinates[0];
    const last = geometry.coordinates[geometry.coordinates.length - 1];
    
    // Allow small tolerance for floating point comparison
    const tolerance = 0.000001;
    const isClosed = 
      Math.abs(first.latitude - last.latitude) < tolerance &&
      Math.abs(first.longitude - last.longitude) < tolerance;
    
    if (!isClosed) {
      // Auto-close the polygon by adding first point at end
      geometry.coordinates.push({ ...first });
    }
  }
  
  /**
   * Validate a single point
   */
  private validatePoint(point: Point): void {
    if (point.latitude < -90 || point.latitude > 90) {
      throw new GeofenceValidationError(
        `Latitude must be between -90 and 90 degrees, got ${point.latitude}`
      );
    }
    
    if (point.longitude < -180 || point.longitude > 180) {
      throw new GeofenceValidationError(
        `Longitude must be between -180 and 180 degrees, got ${point.longitude}`
      );
    }
  }
  
  /**
   * Validate geofence type
   * Requirement 2.4: Type must be valid enum value
   */
  private validateGeofenceType(type: GeofenceType): void {
    const validTypes = Object.values(GeofenceType);
    if (!validTypes.includes(type)) {
      throw new GeofenceValidationError(
        `Geofence type must be one of: ${validTypes.join(', ')}`
      );
    }
  }
  
  // ==========================================================================
  // Database Mapping Methods
  // ==========================================================================
  
  /**
   * Prepare geometry for database insertion
   */
  private prepareGeometryForDB(geometry: Geometry): { geometrySQL: string; radius: number | null } {
    if (geometry.type === 'circle') {
      const circle = geometry as CircularGeometry;
      return {
        geometrySQL: `ST_SetSRID(ST_MakePoint(${circle.center.longitude}, ${circle.center.latitude}), 4326)`,
        radius: circle.radius
      };
    } else {
      const polygon = geometry as PolygonGeometry;
      const coords = polygon.coordinates
        .map(p => `${p.longitude} ${p.latitude}`)
        .join(', ');
      return {
        geometrySQL: `ST_SetSRID(ST_GeomFromText('POLYGON((${coords}))'), 4326)`,
        radius: null
      };
    }
  }
  
  /**
   * Map database row to Geofence entity
   */
  private mapRowToGeofence(row: any): Geofence {
    // Parse geometry from GeoJSON
    const geometryJson = typeof row.geometry_json === 'string' 
      ? JSON.parse(row.geometry_json)
      : row.geometry_json;
    
    let geometry: Geometry;
    
    if (row.radius) {
      // Circular geofence
      const coords = geometryJson.coordinates;
      geometry = {
        type: 'circle',
        center: {
          longitude: coords[0],
          latitude: coords[1]
        },
        radius: parseFloat(row.radius)
      };
    } else {
      // Polygon geofence
      const coords = geometryJson.coordinates[0]; // First ring of polygon
      geometry = {
        type: 'polygon',
        coordinates: coords.map((c: number[]) => ({
          longitude: c[0],
          latitude: c[1]
        }))
      };
    }
    
    return {
      id: row.id,
      name: row.name,
      type: row.type as GeofenceType,
      geometry,
      radius: row.radius ? parseFloat(row.radius) : null,
      metadata: row.metadata || {},
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at
    };
  }
}

// Export singleton instance
export const geofenceService = new GeofenceService();
