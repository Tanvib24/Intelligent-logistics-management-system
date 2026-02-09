-- ============================================================================
-- Geofencing and Real-Time Vehicle Tracking System - Database Schema
-- ============================================================================
-- This script creates the tracking schema with PostGIS support for geospatial
-- data storage and querying. It includes tables for geofences, vehicle locations,
-- geofence events, and tracking sessions.
--
-- Prerequisites:
-- - PostgreSQL 14+ with PostGIS 3.x extension
-- - Existing core schema with vehicles, shipments tables
-- - Existing warehouse schema with warehouses table
-- - Existing auth schema with users table
--
-- Usage:
--   psql -U postgres -d logistics_core1 -f tracking-schema.sql
-- ============================================================================

-- Enable PostGIS extension if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create tracking schema
CREATE SCHEMA IF NOT EXISTS tracking;

-- ============================================================================
-- Table: tracking.geofences
-- ============================================================================
-- Stores virtual geographic boundaries (circular or polygon) for monitoring
-- vehicle movements. Geofences can represent warehouse zones, buyer locations,
-- risk zones, or custom monitoring areas.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.geofences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('warehouse_zone', 'buyer_location', 'risk_zone', 'custom_zone')),
  geometry GEOMETRY(GEOMETRY, 4326) NOT NULL,
  radius NUMERIC(10, 2) CHECK (radius IS NULL OR (radius >= 50 AND radius <= 2000)),
  metadata JSONB DEFAULT '{}',
  created_by UUID NOT NULL REFERENCES core.users(user_id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for geofences table
CREATE INDEX IF NOT EXISTS idx_geofences_geometry ON tracking.geofences USING GIST(geometry);
CREATE INDEX IF NOT EXISTS idx_geofences_type ON tracking.geofences(type);
CREATE INDEX IF NOT EXISTS idx_geofences_created_by ON tracking.geofences(created_by);
CREATE INDEX IF NOT EXISTS idx_geofences_deleted_at ON tracking.geofences(deleted_at) WHERE deleted_at IS NULL;

-- Comments for geofences table
COMMENT ON TABLE tracking.geofences IS 'Virtual geographic boundaries for monitoring vehicle movements';
COMMENT ON COLUMN tracking.geofences.geometry IS 'PostGIS geometry (POINT for circular, POLYGON for polygon geofences)';
COMMENT ON COLUMN tracking.geofences.radius IS 'Radius in meters for circular geofences (50-2000m), NULL for polygons';
COMMENT ON COLUMN tracking.geofences.metadata IS 'Additional geofence data (associated entities, alert settings, etc.)';
COMMENT ON COLUMN tracking.geofences.deleted_at IS 'Soft delete timestamp, NULL for active geofences';

-- ============================================================================
-- Table: tracking.tracking_sessions
-- ============================================================================
-- Tracks continuous periods of location tracking for vehicles during shipment
-- delivery. Sessions are created when shipments enter "in_transit" status and
-- closed when delivered or cancelled.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.tracking_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES core.vehicles(vehicle_id) ON DELETE RESTRICT,
  shipment_id UUID REFERENCES core.shipments(shipment_id) ON DELETE SET NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT single_active_session_per_vehicle UNIQUE (vehicle_id, status) 
    DEFERRABLE INITIALLY DEFERRED
);

-- Partial unique index to enforce single active session per vehicle
CREATE UNIQUE INDEX IF NOT EXISTS idx_tracking_sessions_vehicle_active 
  ON tracking.tracking_sessions(vehicle_id) 
  WHERE status = 'active';

-- Indexes for tracking_sessions table
CREATE INDEX IF NOT EXISTS idx_tracking_sessions_vehicle_id ON tracking.tracking_sessions(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_tracking_sessions_shipment_id ON tracking.tracking_sessions(shipment_id);
CREATE INDEX IF NOT EXISTS idx_tracking_sessions_status ON tracking.tracking_sessions(status);
CREATE INDEX IF NOT EXISTS idx_tracking_sessions_start_time ON tracking.tracking_sessions(start_time DESC);

-- Comments for tracking_sessions table
COMMENT ON TABLE tracking.tracking_sessions IS 'Continuous periods of location tracking for vehicles during shipment delivery';
COMMENT ON COLUMN tracking.tracking_sessions.status IS 'Session status: active (tracking), completed (delivered), cancelled (shipment cancelled)';
COMMENT ON CONSTRAINT single_active_session_per_vehicle ON tracking.tracking_sessions IS 'Ensures only one active session per vehicle at a time';

-- ============================================================================
-- Table: tracking.vehicle_locations
-- ============================================================================
-- Stores timestamped GPS coordinates for vehicle positions. This is the primary
-- table for location history and real-time tracking data. Locations are associated
-- with tracking sessions for trip analytics.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.vehicle_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES core.vehicles(vehicle_id) ON DELETE CASCADE,
  location GEOMETRY(POINT, 4326) NOT NULL,
  speed NUMERIC(6, 2) CHECK (speed IS NULL OR speed >= 0),
  heading NUMERIC(5, 2) CHECK (heading IS NULL OR (heading >= 0 AND heading < 360)),
  accuracy NUMERIC(6, 2) CHECK (accuracy IS NULL OR accuracy > 0),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  session_id UUID REFERENCES tracking.tracking_sessions(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for vehicle_locations table
CREATE INDEX IF NOT EXISTS idx_vehicle_locations_vehicle_id ON tracking.vehicle_locations(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_locations_timestamp ON tracking.vehicle_locations(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_vehicle_locations_session_id ON tracking.vehicle_locations(session_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_locations_location ON tracking.vehicle_locations USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_vehicle_locations_vehicle_timestamp ON tracking.vehicle_locations(vehicle_id, timestamp DESC);

-- Comments for vehicle_locations table
COMMENT ON TABLE tracking.vehicle_locations IS 'Timestamped GPS coordinates for vehicle positions';
COMMENT ON COLUMN tracking.vehicle_locations.location IS 'PostGIS POINT geometry (longitude, latitude) in WGS84 (SRID 4326)';
COMMENT ON COLUMN tracking.vehicle_locations.speed IS 'Vehicle speed in km/h';
COMMENT ON COLUMN tracking.vehicle_locations.heading IS 'Vehicle heading in degrees (0-359, 0=North, 90=East)';
COMMENT ON COLUMN tracking.vehicle_locations.accuracy IS 'GPS accuracy in meters';
COMMENT ON COLUMN tracking.vehicle_locations.timestamp IS 'Timestamp when location was recorded (from GPS device)';

-- ============================================================================
-- Table: tracking.geofence_events
-- ============================================================================
-- Records vehicle entry and exit events for geofences. These events trigger
-- alerts and are used for analytics. Events are immutable once created.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.geofence_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  geofence_id UUID NOT NULL REFERENCES tracking.geofences(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL REFERENCES core.vehicles(vehicle_id) ON DELETE CASCADE,
  event_type VARCHAR(10) NOT NULL CHECK (event_type IN ('entry', 'exit')),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  location GEOMETRY(POINT, 4326) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for geofence_events table
CREATE INDEX IF NOT EXISTS idx_geofence_events_geofence_id ON tracking.geofence_events(geofence_id);
CREATE INDEX IF NOT EXISTS idx_geofence_events_vehicle_id ON tracking.geofence_events(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_geofence_events_timestamp ON tracking.geofence_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_geofence_events_vehicle_geofence ON tracking.geofence_events(vehicle_id, geofence_id, timestamp DESC);

-- Comments for geofence_events table
COMMENT ON TABLE tracking.geofence_events IS 'Records of vehicle entry and exit events for geofences';
COMMENT ON COLUMN tracking.geofence_events.event_type IS 'Event type: entry (vehicle entered geofence) or exit (vehicle exited geofence)';
COMMENT ON COLUMN tracking.geofence_events.location IS 'Vehicle location when event occurred';

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update updated_at timestamp on geofences
CREATE OR REPLACE FUNCTION tracking.update_geofences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_geofences_updated_at
  BEFORE UPDATE ON tracking.geofences
  FOR EACH ROW
  EXECUTE FUNCTION tracking.update_geofences_updated_at();

-- Update updated_at timestamp on tracking_sessions
CREATE OR REPLACE FUNCTION tracking.update_tracking_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_tracking_sessions_updated_at
  BEFORE UPDATE ON tracking.tracking_sessions
  FOR EACH ROW
  EXECUTE FUNCTION tracking.update_tracking_sessions_updated_at();

-- ============================================================================
-- Verification Queries
-- ============================================================================

-- Verify PostGIS extension is enabled
SELECT PostGIS_Version();

-- Verify all tables were created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'tracking' 
ORDER BY table_name;

-- Verify spatial indexes were created
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'tracking'
  AND indexdef LIKE '%GIST%'
ORDER BY tablename, indexname;

-- Verify foreign key constraints
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'tracking'
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================================
-- Sample Data (Optional - for testing)
-- ============================================================================

-- Note: Sample data insertion is optional and should be run separately
-- after verifying the schema is correctly set up.

-- ============================================================================
-- Migration Complete
-- ============================================================================

SELECT 'Tracking schema created successfully!' AS status;
