-- Production Database Indexes
-- Run this script to optimize query performance
-- Expected improvement: 10-100x faster queries

-- ============================================
-- SHIPMENTS TABLE INDEXES
-- ============================================

-- Filter by delivery status (very common)
CREATE INDEX IF NOT EXISTS idx_shipments_delivery_status 
ON core.shipments(delivery_status);

-- Lookup by driver (driver dashboard)
CREATE INDEX IF NOT EXISTS idx_shipments_driver_id 
ON core.shipments(driver_id) 
WHERE driver_id IS NOT NULL;

-- Lookup by vehicle
CREATE INDEX IF NOT EXISTS idx_shipments_vehicle_id 
ON core.shipments(vehicle_id) 
WHERE vehicle_id IS NOT NULL;

-- Lookup by warehouse
CREATE INDEX IF NOT EXISTS idx_shipments_warehouse_id 
ON core.shipments(warehouse_id);

-- Sort by planned ETA
CREATE INDEX IF NOT EXISTS idx_shipments_planned_eta 
ON core.shipments(planned_eta DESC);

-- Partial index for active shipments only
CREATE INDEX IF NOT EXISTS idx_active_shipments 
ON core.shipments(delivery_status, planned_eta DESC) 
WHERE delivery_status IN ('pending', 'in_transit');

-- ============================================
-- VEHICLES TABLE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_vehicles_type 
ON core.vehicles(type);

CREATE INDEX IF NOT EXISTS idx_vehicles_fuel_type 
ON core.vehicles(fuel_type);

-- ============================================
-- DRIVERS TABLE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_drivers_vehicle_id 
ON core.drivers(vehicle_id);

CREATE INDEX IF NOT EXISTS idx_drivers_experience 
ON core.drivers(experience_level);

-- ============================================
-- USERS TABLE INDEXES
-- ============================================

-- Email lookup (login) - CRITICAL
CREATE INDEX IF NOT EXISTS idx_users_email 
ON core.users(email);

-- Role-based queries
CREATE INDEX IF NOT EXISTS idx_users_role 
ON core.users(role);

-- MSME user lookup
CREATE INDEX IF NOT EXISTS idx_users_msme_id 
ON core.users(msme_id) 
WHERE msme_id IS NOT NULL;

-- Driver user lookup
CREATE INDEX IF NOT EXISTS idx_users_driver_id 
ON core.users(driver_id) 
WHERE driver_id IS NOT NULL;

-- Active users only
CREATE INDEX IF NOT EXISTS idx_active_users 
ON core.users(email, role) 
WHERE is_active = true;

-- ============================================
-- WAREHOUSES TABLE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_warehouses_msme_id 
ON warehouse.warehouses(msme_id);

-- Geospatial index for location queries
CREATE INDEX IF NOT EXISTS idx_warehouses_location 
ON warehouse.warehouses(lat, lng);

-- ============================================
-- ANALYZE TABLES
-- ============================================
-- Update statistics for query planner

ANALYZE core.shipments;
ANALYZE core.vehicles;
ANALYZE core.drivers;
ANALYZE core.users;

-- ============================================
-- VERIFY INDEXES
-- ============================================

SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname IN ('core', 'warehouse', 'audit')
  AND indexname LIKE 'idx_%'
ORDER BY schemaname, tablename, indexname;
