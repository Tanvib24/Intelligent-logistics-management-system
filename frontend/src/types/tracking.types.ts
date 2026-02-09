// Tracking System Types

export interface Point {
  latitude: number;
  longitude: number;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  type: string;
  capacity: number;
  currentLocation?: VehicleLocation;
  driver?: {
    id: string;
    name: string;
  };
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

export interface Geofence {
  id: string;
  name: string;
  type: GeofenceType;
  geometry: Geometry;
  radius: number | null;
  metadata: Record<string, any>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export type GeofenceType = 'warehouse_zone' | 'buyer_location' | 'risk_zone' | 'custom_zone';

export type Geometry = CircularGeometry | PolygonGeometry;

export interface CircularGeometry {
  type: 'circle';
  center: Point;
  radius: number;
}

export interface PolygonGeometry {
  type: 'polygon';
  coordinates: Point[];
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  latitude?: number;
  longitude?: number;
}

export interface GeofenceEvent {
  id: string;
  geofenceId: string;
  geofenceName: string;
  vehicleId: string;
  eventType: 'entry' | 'exit';
  timestamp: Date;
  location: Point;
}

export interface VehicleStatus {
  vehicle: Vehicle;
  location: VehicleLocation | null;
  lastUpdate: Date | null;
  status: 'active' | 'idle' | 'offline';
}

export interface Alert {
  id: string;
  type: string;
  priority: 'high' | 'medium' | 'low';
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  metadata?: Record<string, any>;
}

export interface ActivityLogEntry {
  id: string;
  vehicleId: string;
  vehicleName: string;
  geofenceId?: string;
  geofenceName?: string;
  eventType: string;
  timestamp: Date;
  details: string;
}
