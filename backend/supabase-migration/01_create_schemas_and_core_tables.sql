-- ============================================================================
-- Supabase Migration Script 1: Core Schema and Tables
-- ============================================================================
-- This script creates the core database structure for MSME Smart Logistics
-- Compatible with: PostgreSQL 14+ (Supabase)
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Create schemas
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS warehouse;
CREATE SCHEMA IF NOT EXISTS audit;

-- ============================================================================
-- TABLE: core.msmes
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.msmes (
    msme_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    city_type TEXT CHECK (city_type IN ('urban', 'semi-urban', 'rural'))
);

COMMENT ON TABLE core.msmes IS 'MSME (Micro, Small, and Medium Enterprises) business entities';
COMMENT ON COLUMN core.msmes.city_type IS 'Type of city where MSME operates';

-- ============================================================================
-- TABLE: core.vehicles
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.vehicles (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL,
    capacity_kg INTEGER NOT NULL CHECK (capacity_kg > 0),
    height_limit_m DOUBLE PRECISION CHECK (height_limit_m > 0),
    fuel_type TEXT NOT NULL
);

COMMENT ON TABLE core.vehicles IS 'Fleet vehicles for shipment delivery';
COMMENT ON COLUMN core.vehicles.capacity_kg IS 'Maximum cargo capacity in kilograms';
COMMENT ON COLUMN core.vehicles.height_limit_m IS 'Maximum height clearance in meters';

-- ============================================================================
-- TABLE: core.drivers
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.drivers (
    driver_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID REFERENCES core.vehicles(vehicle_id) ON DELETE SET NULL,
    experience_level TEXT CHECK (experience_level IN ('low', 'medium', 'high')),
    avg_speed_kmph INTEGER CHECK (avg_speed_kmph > 0 AND avg_speed_kmph <= 120),
    shift_start_time TIME WITHOUT TIME ZONE,
    reliability_score DOUBLE PRECISION CHECK (reliability_score >= 0.0 AND reliability_score <= 1.0)
);

COMMENT ON TABLE core.drivers IS 'Driver information and performance metrics';
COMMENT ON COLUMN core.drivers.reliability_score IS 'Driver reliability score (0.0 to 1.0)';

-- ============================================================================
-- TABLE: warehouse.warehouses
-- ============================================================================
CREATE TABLE IF NOT EXISTS warehouse.warehouses (
    warehouse_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    msme_id UUID NOT NULL REFERENCES core.msmes(msme_id) ON DELETE CASCADE,
    lat DOUBLE PRECISION NOT NULL CHECK (lat >= -90 AND lat <= 90),
    lng DOUBLE PRECISION NOT NULL CHECK (lng >= -180 AND lng <= 180),
    current_stock INTEGER NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
    reorder_threshold INTEGER NOT NULL CHECK (reorder_threshold >= 0),
    daily_outflow_rate INTEGER NOT NULL CHECK (daily_outflow_rate >= 0)
);

COMMENT ON TABLE warehouse.warehouses IS 'Warehouse locations and inventory management';
COMMENT ON COLUMN warehouse.warehouses.lat IS 'Warehouse latitude coordinate';
COMMENT ON COLUMN warehouse.warehouses.lng IS 'Warehouse longitude coordinate';

-- ============================================================================
-- TABLE: core.shipments
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.shipments (
    shipment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES warehouse.warehouses(warehouse_id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES core.vehicles(vehicle_id) ON DELETE SET NULL,
    driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
    buyer_msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
    priority TEXT CHECK (priority IN ('low', 'medium', 'high')),
    planned_dispatch_time TIMESTAMP WITHOUT TIME ZONE,
    planned_eta TIMESTAMP WITHOUT TIME ZONE,
    actual_eta TIMESTAMP WITHOUT TIME ZONE,
    delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'in_transit', 'delivered', 'delayed', 'cancelled')),
    delivery_street TEXT,
    delivery_city TEXT,
    delivery_state TEXT,
    delivery_pincode VARCHAR(6),
    delivery_latitude DECIMAL(10, 8) CHECK (delivery_latitude IS NULL OR (delivery_latitude >= -90 AND delivery_latitude <= 90)),
    delivery_longitude DECIMAL(11, 8) CHECK (delivery_longitude IS NULL OR (delivery_longitude >= -180 AND delivery_longitude <= 180)),
    notes TEXT CHECK (notes IS NULL OR LENGTH(notes) <= 500),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE core.shipments IS 'Shipment tracking and delivery information';
COMMENT ON COLUMN core.shipments.buyer_msme_id IS 'MSME receiving the shipment';
COMMENT ON COLUMN core.shipments.delivery_status IS 'Current delivery status';
COMMENT ON COLUMN core.shipments.notes IS 'Additional notes (max 500 characters)';

-- ============================================================================
-- TABLE: core.shipment_items
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.shipment_items (
    item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipment_id UUID NOT NULL REFERENCES core.shipments(shipment_id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    quantity NUMERIC(10,2) NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL CHECK (unit IN ('kg', 'pieces', 'liters', 'boxes', 'pallets')),
    weight_kg NUMERIC(10,2) CHECK (weight_kg IS NULL OR weight_kg > 0),
    notes TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE core.shipment_items IS 'Individual items within a shipment';
COMMENT ON COLUMN core.shipment_items.weight_kg IS 'Item weight for capacity planning';

-- ============================================================================
-- TABLE: core.users
-- ============================================================================
CREATE TABLE IF NOT EXISTS core.users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Super_Admin', 'Admin', 'MSME_Seller', 'MSME_Buyer', 'Driver')),
    msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
    driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITHOUT TIME ZONE
);

COMMENT ON TABLE core.users IS 'User accounts for authentication and authorization';
COMMENT ON COLUMN core.users.role IS 'User role: Super_Admin, Admin, MSME_Seller, MSME_Buyer, Driver';

-- ============================================================================
-- TABLE: audit.audit_log
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit.audit_log (
    audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL,
    event_type TEXT NOT NULL,
    timestamp TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    actor_user_id UUID REFERENCES core.users(user_id) ON DELETE SET NULL,
    actor_role TEXT,
    actor_msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
    actor_driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
    action TEXT,
    affected_entities JSONB,
    event_payload JSONB,
    compressed BOOLEAN DEFAULT false,
    compressed_payload BYTEA,
    archived BOOLEAN DEFAULT false,
    archived_at TIMESTAMP WITHOUT TIME ZONE,
    archive_location TEXT,
    immutable BOOLEAN DEFAULT true CHECK (immutable = true),
    recorded_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE audit.audit_log IS 'Immutable audit trail of all system events';
COMMENT ON COLUMN audit.audit_log.immutable IS 'Always true - records cannot be modified';

-- ============================================================================
-- TABLE: audit.audit_log_staging
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit.audit_log_staging (
    audit_id TEXT,
    event_id TEXT,
    event_type TEXT,
    timestamp TEXT,
    actor_user_id TEXT,
    actor_role TEXT,
    actor_msme_id TEXT,
    actor_driver_id TEXT,
    action TEXT,
    affected_entities TEXT,
    event_payload TEXT,
    compressed TEXT,
    compressed_payload TEXT,
    archived TEXT,
    archived_at TEXT,
    archive_location TEXT,
    immutable TEXT,
    recorded_at TEXT
);

COMMENT ON TABLE audit.audit_log_staging IS 'Staging table for audit log data imports (all TEXT columns for flexibility)';

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Shipments indexes
CREATE INDEX IF NOT EXISTS idx_shipments_delivery_status ON core.shipments(delivery_status);
CREATE INDEX IF NOT EXISTS idx_shipments_driver_id ON core.shipments(driver_id) WHERE driver_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shipments_vehicle_id ON core.shipments(vehicle_id) WHERE vehicle_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shipments_warehouse_id ON core.shipments(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_shipments_buyer_msme_id ON core.shipments(buyer_msme_id);
CREATE INDEX IF NOT EXISTS idx_shipments_planned_eta ON core.shipments(planned_eta DESC);
CREATE INDEX IF NOT EXISTS idx_active_shipments ON core.shipments(delivery_status, planned_eta DESC) WHERE delivery_status IN ('pending', 'in_transit');
CREATE INDEX IF NOT EXISTS idx_shipments_delivery_location ON core.shipments(delivery_latitude, delivery_longitude) WHERE delivery_latitude IS NOT NULL AND delivery_longitude IS NOT NULL;

-- Shipment items indexes
CREATE INDEX IF NOT EXISTS idx_shipment_items_shipment_id ON core.shipment_items(shipment_id);
CREATE INDEX IF NOT EXISTS idx_shipment_items_product_name ON core.shipment_items(product_name);

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON core.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON core.users(role);
CREATE INDEX IF NOT EXISTS idx_users_msme_id ON core.users(msme_id) WHERE msme_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_driver_id ON core.users(driver_id) WHERE driver_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_active_users ON core.users(email, role) WHERE is_active = true;

-- Drivers indexes
CREATE INDEX IF NOT EXISTS idx_drivers_vehicle_id ON core.drivers(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_drivers_experience ON core.drivers(experience_level);

-- Vehicles indexes
CREATE INDEX IF NOT EXISTS idx_vehicles_type ON core.vehicles(type);
CREATE INDEX IF NOT EXISTS idx_vehicles_fuel_type ON core.vehicles(fuel_type);

-- Warehouses indexes
CREATE INDEX IF NOT EXISTS idx_warehouses_msme_id ON warehouse.warehouses(msme_id);
CREATE INDEX IF NOT EXISTS idx_warehouses_location ON warehouse.warehouses(lat, lng);

-- Audit log indexes
CREATE INDEX IF NOT EXISTS idx_audit_log_event_type ON audit.audit_log(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit.audit_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_user_id ON audit.audit_log(actor_user_id) WHERE actor_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_role ON audit.audit_log(actor_role);
CREATE INDEX IF NOT EXISTS idx_audit_log_affected_entities ON audit.audit_log USING GIN(affected_entities);
CREATE INDEX IF NOT EXISTS idx_audit_log_event_payload ON audit.audit_log USING GIN(event_payload) WHERE event_payload IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_log_archived ON audit.audit_log(archived) WHERE archived = false;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for shipments
DROP TRIGGER IF EXISTS trigger_update_shipments_updated_at ON core.shipments;
CREATE TRIGGER trigger_update_shipments_updated_at
    BEFORE UPDATE ON core.shipments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for users
DROP TRIGGER IF EXISTS trigger_update_users_updated_at ON core.users;
CREATE TRIGGER trigger_update_users_updated_at
    BEFORE UPDATE ON core.users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to enforce audit log immutability
CREATE OR REPLACE FUNCTION enforce_audit_log_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Audit log records cannot be deleted';
    END IF;
    
    IF TG_OP = 'UPDATE' THEN
        -- Only allow updates to compression and archival fields
        IF OLD.audit_id != NEW.audit_id OR
           OLD.event_id != NEW.event_id OR
           OLD.event_type != NEW.event_type OR
           OLD.timestamp != NEW.timestamp OR
           OLD.actor_user_id IS DISTINCT FROM NEW.actor_user_id OR
           OLD.actor_role IS DISTINCT FROM NEW.actor_role OR
           OLD.action IS DISTINCT FROM NEW.action OR
           OLD.affected_entities IS DISTINCT FROM NEW.affected_entities OR
           OLD.event_payload IS DISTINCT FROM NEW.event_payload OR
           OLD.recorded_at != NEW.recorded_at THEN
            RAISE EXCEPTION 'Audit log records are immutable';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for audit log immutability
DROP TRIGGER IF EXISTS trigger_enforce_audit_log_immutability ON audit.audit_log;
CREATE TRIGGER trigger_enforce_audit_log_immutability
    BEFORE UPDATE OR DELETE ON audit.audit_log
    FOR EACH ROW
    EXECUTE FUNCTION enforce_audit_log_immutability();

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify schemas
SELECT schema_name 
FROM information_schema.schemata 
WHERE schema_name IN ('core', 'warehouse', 'audit')
ORDER BY schema_name;

-- Verify tables
SELECT table_schema, table_name 
FROM information_schema.tables 
WHERE table_schema IN ('core', 'warehouse', 'audit')
ORDER BY table_schema, table_name;

-- Verify indexes
SELECT 
    schemaname,
    tablename,
    indexname
FROM pg_indexes
WHERE schemaname IN ('core', 'warehouse', 'audit')
ORDER BY schemaname, tablename, indexname;

SELECT 'Core schema and tables created successfully!' AS status;
