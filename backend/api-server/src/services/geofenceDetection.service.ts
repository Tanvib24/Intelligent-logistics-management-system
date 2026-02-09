/**
 * Geofence Detection Service
 * 
 * PHASE-1 IMPLEMENTATION
 * - Rule-based geofence detection
 * - No AI/ML, no complex algorithms
 * - Deterministic and auditable
 * - Emits events for agent consumption
 * 
 * CORE PRINCIPLE: Detection only, no autonomous action
 */

import geofencesConfig from '../config/geofences.config.json';
import { eventBus } from './eventBus.service';

// ==========================================================================
// Types
// ==========================================================================

interface Coordinates {
  lat: number;
  lng: number;
}

interface GeofenceZone {
  zone_id: string;
  zone_name: string;
  zone_type: 'CONGESTION_ZONE' | 'WAREHOUSE_ZONE' | 'RESTRICTED_ZONE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  geometry: {
    type: 'polygon' | 'circle';
    coordinates?: number[][];
    center?: number[];
    radius_meters?: number;
  };
  rules: {
    speed_limit_kmph?: number;
    max_dwell_time_minutes?: number;
    expected_loading_time_minutes?: number;
    vehicle_restrictions?: {
      max_height_meters?: number;
      max_weight_kg?: number;
      prohibited_vehicle_types?: string[];
      allowed_hours?: {
        start: string;
        end: string;
      };
    };
    active_hours?: {
      start: string;
      end: string;
    };
    active_days?: string[];
  };
  metadata: any;
}

interface VehicleState {
  vehicle_id: string;
  shipment_id?: string;
  current_location: Coordinates;
  speed_kmph?: number;
  vehicle_type?: string;
  vehicle_height_meters?: number;
  vehicle_weight_kg?: number;
  timestamp: Date;
}

interface ZoneEntry {
  vehicle_id: string;
  zone_id: string;
  entry_time: Date;
  entry_location: Coordinates;
}

// ==========================================================================
// In-Memory State (Phase-1: Simple tracking)
// ==========================================================================

// Track which vehicles are currently in which zones
const vehicleZoneState = new Map<string, Set<string>>(); // vehicle_id -> Set<zone_id>

// Track zone entry times for dwell time calculation
const zoneEntryTimes = new Map<string, ZoneEntry>(); // `${vehicle_id}_${zone_id}` -> ZoneEntry

// ==========================================================================
// Geofence Detection Logic
// ==========================================================================

/**
 * Check if a point is inside a polygon using ray-casting algorithm
 * Simple, deterministic, no external libraries
 */
function isPointInPolygon(point: Coordinates, polygon: number[][]): boolean {
  const x = point.lat;
  const y = point.lng;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];

    const intersect = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Check if a point is inside a circle
 * Uses simple distance calculation
 */
function isPointInCircle(point: Coordinates, center: number[], radiusMeters: number): boolean {
  const R = 6371000; // Earth radius in meters
  const lat1 = point.lat * Math.PI / 180;
  const lat2 = center[0] * Math.PI / 180;
  const deltaLat = (center[0] - point.lat) * Math.PI / 180;
  const deltaLng = (center[1] - point.lng) * Math.PI / 180;

  const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance <= radiusMeters;
}

/**
 * Check if a zone is currently active based on time and day
 */
function isZoneActive(zone: GeofenceZone): boolean {
  const now = new Date();
  const currentDay = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][now.getDay()];
  const currentTime = now.toTimeString().substring(0, 5); // HH:MM format

  // Check active days
  if (zone.rules.active_days && !zone.rules.active_days.includes(currentDay)) {
    return false;
  }

  // Check active hours
  if (zone.rules.active_hours) {
    const { start, end } = zone.rules.active_hours;
    if (currentTime < start || currentTime > end) {
      return false;
    }
  }

  return true;
}

/**
 * Check if vehicle violates zone restrictions
 */
function checkVehicleRestrictions(vehicle: VehicleState, zone: GeofenceZone): string | null {
  const restrictions = zone.rules.vehicle_restrictions;
  if (!restrictions) return null;

  // Check height restriction
  if (restrictions.max_height_meters && vehicle.vehicle_height_meters) {
    if (vehicle.vehicle_height_meters > restrictions.max_height_meters) {
      return `Vehicle height ${vehicle.vehicle_height_meters}m exceeds zone limit ${restrictions.max_height_meters}m`;
    }
  }

  // Check weight restriction
  if (restrictions.max_weight_kg && vehicle.vehicle_weight_kg) {
    if (vehicle.vehicle_weight_kg > restrictions.max_weight_kg) {
      return `Vehicle weight ${vehicle.vehicle_weight_kg}kg exceeds zone limit ${restrictions.max_weight_kg}kg`;
    }
  }

  // Check prohibited vehicle types
  if (restrictions.prohibited_vehicle_types && vehicle.vehicle_type) {
    if (restrictions.prohibited_vehicle_types.includes(vehicle.vehicle_type)) {
      // Check if there are allowed hours for this vehicle type
      if (restrictions.allowed_hours) {
        const currentTime = new Date().toTimeString().substring(0, 5);
        const { start, end } = restrictions.allowed_hours;
        if (currentTime >= start && currentTime <= end) {
          return null; // Allowed during these hours
        }
      }
      return `Vehicle type ${vehicle.vehicle_type} is prohibited in this zone`;
    }
  }

  return null;
}

/**
 * Detect which zones a vehicle is currently in
 */
function detectZones(vehicle: VehicleState): GeofenceZone[] {
  const zones: GeofenceZone[] = [];
  const allZones = geofencesConfig.geofences as GeofenceZone[];

  for (const zone of allZones) {
    // Skip inactive zones
    if (!isZoneActive(zone)) continue;

    let isInside = false;

    if (zone.geometry.type === 'polygon' && zone.geometry.coordinates) {
      isInside = isPointInPolygon(vehicle.current_location, zone.geometry.coordinates);
    } else if (zone.geometry.type === 'circle' && zone.geometry.center && zone.geometry.radius_meters) {
      isInside = isPointInCircle(vehicle.current_location, zone.geometry.center, zone.geometry.radius_meters);
    }

    if (isInside) {
      zones.push(zone);
    }
  }

  return zones;
}

// ==========================================================================
// Event Emission
// ==========================================================================

function emitGeofenceEntered(vehicle: VehicleState, zone: GeofenceZone) {
  eventBus.emit('GeofenceEntered', {
    event_id: `GF_ENTER_${Date.now()}_${vehicle.vehicle_id}`,
    vehicle_id: vehicle.vehicle_id,
    shipment_id: vehicle.shipment_id,
    zone_id: zone.zone_id,
    zone_name: zone.zone_name,
    zone_type: zone.zone_type,
    severity: zone.severity,
    location: vehicle.current_location,
    timestamp: new Date().toISOString(),
    metadata: {
      speed_kmph: vehicle.speed_kmph,
      zone_rules: zone.rules
    }
  });

  console.log(`[GeofenceDetection] Vehicle ${vehicle.vehicle_id} ENTERED zone ${zone.zone_id} (${zone.zone_type})`);
}

function emitGeofenceExited(vehicle: VehicleState, zone: GeofenceZone, dwellTimeMinutes: number) {
  eventBus.emit('GeofenceExited', {
    event_id: `GF_EXIT_${Date.now()}_${vehicle.vehicle_id}`,
    vehicle_id: vehicle.vehicle_id,
    shipment_id: vehicle.shipment_id,
    zone_id: zone.zone_id,
    zone_name: zone.zone_name,
    zone_type: zone.zone_type,
    dwell_time_minutes: dwellTimeMinutes,
    location: vehicle.current_location,
    timestamp: new Date().toISOString(),
    metadata: {
      expected_dwell_time: zone.rules.max_dwell_time_minutes
    }
  });

  console.log(`[GeofenceDetection] Vehicle ${vehicle.vehicle_id} EXITED zone ${zone.zone_id} after ${dwellTimeMinutes} minutes`);
}

function emitProlongedStay(vehicle: VehicleState, zone: GeofenceZone, dwellTimeMinutes: number) {
  eventBus.emit('ProlongedStayInZone', {
    event_id: `GF_PROLONGED_${Date.now()}_${vehicle.vehicle_id}`,
    vehicle_id: vehicle.vehicle_id,
    shipment_id: vehicle.shipment_id,
    zone_id: zone.zone_id,
    zone_name: zone.zone_name,
    zone_type: zone.zone_type,
    severity: zone.severity,
    dwell_time_minutes: dwellTimeMinutes,
    max_dwell_time_minutes: zone.rules.max_dwell_time_minutes,
    location: vehicle.current_location,
    timestamp: new Date().toISOString(),
    reason: zone.zone_type === 'WAREHOUSE_ZONE' ? 'warehouse_delay' : 'congestion_delay'
  });

  console.log(`[GeofenceDetection] Vehicle ${vehicle.vehicle_id} PROLONGED STAY in zone ${zone.zone_id} (${dwellTimeMinutes} min)`);
}

function emitRestrictionViolation(vehicle: VehicleState, zone: GeofenceZone, violation: string) {
  eventBus.emit('RouteRestrictionViolated', {
    event_id: `GF_VIOLATION_${Date.now()}_${vehicle.vehicle_id}`,
    vehicle_id: vehicle.vehicle_id,
    shipment_id: vehicle.shipment_id,
    zone_id: zone.zone_id,
    zone_name: zone.zone_name,
    zone_type: zone.zone_type,
    severity: zone.severity,
    violation_reason: violation,
    location: vehicle.current_location,
    timestamp: new Date().toISOString(),
    metadata: {
      vehicle_type: vehicle.vehicle_type,
      vehicle_height_meters: vehicle.vehicle_height_meters,
      vehicle_weight_kg: vehicle.vehicle_weight_kg,
      zone_restrictions: zone.rules.vehicle_restrictions
    }
  });

  console.log(`[GeofenceDetection] Vehicle ${vehicle.vehicle_id} RESTRICTION VIOLATION in zone ${zone.zone_id}: ${violation}`);
}

// ==========================================================================
// Main Detection Function
// ==========================================================================

/**
 * Process vehicle location update and detect geofence events
 * Called on every TruckLocationUpdated event
 */
export function processLocationUpdate(vehicle: VehicleState): void {
  const currentZones = detectZones(vehicle);
  const currentZoneIds = new Set(currentZones.map(z => z.zone_id));
  const previousZoneIds = vehicleZoneState.get(vehicle.vehicle_id) || new Set();

  // Detect ENTERED zones
  for (const zone of currentZones) {
    if (!previousZoneIds.has(zone.zone_id)) {
      // Vehicle just entered this zone
      emitGeofenceEntered(vehicle, zone);

      // Record entry time
      const entryKey = `${vehicle.vehicle_id}_${zone.zone_id}`;
      zoneEntryTimes.set(entryKey, {
        vehicle_id: vehicle.vehicle_id,
        zone_id: zone.zone_id,
        entry_time: new Date(),
        entry_location: vehicle.current_location
      });

      // Check for immediate restriction violations
      const violation = checkVehicleRestrictions(vehicle, zone);
      if (violation) {
        emitRestrictionViolation(vehicle, zone, violation);
      }
    } else {
      // Vehicle is still in this zone - check dwell time
      const entryKey = `${vehicle.vehicle_id}_${zone.zone_id}`;
      const entry = zoneEntryTimes.get(entryKey);

      if (entry && zone.rules.max_dwell_time_minutes) {
        const dwellTimeMinutes = (new Date().getTime() - entry.entry_time.getTime()) / (1000 * 60);

        // Emit prolonged stay if exceeded max dwell time
        if (dwellTimeMinutes > zone.rules.max_dwell_time_minutes) {
          emitProlongedStay(vehicle, zone, Math.round(dwellTimeMinutes));
        }
      }
    }
  }

  // Detect EXITED zones
  for (const previousZoneId of previousZoneIds) {
    if (!currentZoneIds.has(previousZoneId)) {
      // Vehicle exited this zone
      const zone = (geofencesConfig.geofences as GeofenceZone[]).find(z => z.zone_id === previousZoneId);
      if (zone) {
        const entryKey = `${vehicle.vehicle_id}_${previousZoneId}`;
        const entry = zoneEntryTimes.get(entryKey);

        const dwellTimeMinutes = entry
          ? Math.round((new Date().getTime() - entry.entry_time.getTime()) / (1000 * 60))
          : 0;

        emitGeofenceExited(vehicle, zone, dwellTimeMinutes);

        // Clean up entry record
        zoneEntryTimes.delete(entryKey);
      }
    }
  }

  // Update vehicle zone state
  vehicleZoneState.set(vehicle.vehicle_id, currentZoneIds);
}

/**
 * Get current zones for a vehicle (for API queries)
 */
export function getCurrentZones(vehicleId: string): string[] {
  const zoneIds = vehicleZoneState.get(vehicleId);
  return zoneIds ? Array.from(zoneIds) : [];
}

/**
 * Get all configured geofences (for map visualization)
 */
export function getAllGeofences(): GeofenceZone[] {
  return geofencesConfig.geofences as GeofenceZone[];
}

/**
 * Clear state for a vehicle (when shipment completes)
 */
export function clearVehicleState(vehicleId: string): void {
  const zoneIds = vehicleZoneState.get(vehicleId) || new Set();

  // Clean up all entry records
  for (const zoneId of zoneIds) {
    const entryKey = `${vehicleId}_${zoneId}`;
    zoneEntryTimes.delete(entryKey);
  }

  vehicleZoneState.delete(vehicleId);
  console.log(`[GeofenceDetection] Cleared state for vehicle ${vehicleId}`);
}
