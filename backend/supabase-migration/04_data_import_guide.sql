-- ============================================================================
-- Supabase Migration Script 4: Data Import to Supabase
-- ============================================================================
-- This script helps import data into Supabase from CSV files
-- Run this in Supabase SQL Editor AFTER running scripts 01 and 02
-- ============================================================================

-- ============================================================================
-- IMPORTANT: CSV Import in Supabase
-- ============================================================================
-- Supabase doesn't support COPY FROM in SQL Editor
-- Use one of these methods:
--
-- METHOD 1: Supabase Dashboard (Recommended for small datasets)
-- 1. Go to Table Editor in Supabase Dashboard
-- 2. Select the table
-- 3. Click "Insert" → "Import data from CSV"
-- 4. Upload your CSV file
--
-- METHOD 2: Supabase CLI (Recommended for large datasets)
-- Use the Supabase CLI with psql:
-- psql "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" -c "\COPY core.msmes FROM 'msmes.csv' CSV HEADER"
--
-- METHOD 3: Application-level import
-- Write a Node.js script to read CSV and insert via pg library
-- ============================================================================

-- ============================================================================
-- IMPORT ORDER (IMPORTANT - Follow this order due to foreign keys)
-- ============================================================================
-- 1. core.msmes (no dependencies)
-- 2. core.vehicles (no dependencies)
-- 3. core.drivers (depends on vehicles)
-- 4. warehouse.warehouses (depends on msmes)
-- 5. core.users (depends on msmes, drivers)
-- 6. core.shipments (depends on warehouses, vehicles, drivers, msmes)
-- 7. core.shipment_items (depends on shipments)
-- 8. audit.audit_log (depends on users, msmes, drivers)
-- 9. audit.audit_log_staging (no dependencies - staging table)
-- 10. tracking.geofences (depends on users)
-- 11. tracking.tracking_sessions (depends on vehicles, shipments)
-- 12. tracking.vehicle_locations (depends on vehicles, tracking_sessions)
-- 13. tracking.geofence_events (depends on geofences, vehicles)

-- ============================================================================
-- VERIFICATION QUERIES (Run after import)
-- ============================================================================

-- Count records in each table
SELECT 'msmes' AS table_name, COUNT(*) AS row_count FROM core.msmes
UNION ALL
SELECT 'vehicles', COUNT(*) FROM core.vehicles
UNION ALL
SELECT 'drivers', COUNT(*) FROM core.drivers
UNION ALL
SELECT 'warehouses', COUNT(*) FROM warehouse.warehouses
UNION ALL
SELECT 'users', COUNT(*) FROM core.users
UNION ALL
SELECT 'shipments', COUNT(*) FROM core.shipments
UNION ALL
SELECT 'shipment_items', COUNT(*) FROM core.shipment_items
UNION ALL
SELECT 'audit_log', COUNT(*) FROM audit.audit_log
UNION ALL
SELECT 'audit_log_staging', COUNT(*) FROM audit.audit_log_staging
ORDER BY table_name;

-- Verify foreign key relationships
SELECT 
    'drivers with invalid vehicle_id' AS check_name,
    COUNT(*) AS invalid_count
FROM core.drivers d
LEFT JOIN core.vehicles v ON d.vehicle_id = v.vehicle_id
WHERE d.vehicle_id IS NOT NULL AND v.vehicle_id IS NULL

UNION ALL

SELECT 
    'warehouses with invalid msme_id',
    COUNT(*)
FROM warehouse.warehouses w
LEFT JOIN core.msmes m ON w.msme_id = m.msme_id
WHERE w.msme_id IS NOT NULL AND m.msme_id IS NULL

UNION ALL

SELECT 
    'users with invalid msme_id',
    COUNT(*)
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
WHERE u.msme_id IS NOT NULL AND m.msme_id IS NULL

UNION ALL

SELECT 
    'users with invalid driver_id',
    COUNT(*)
FROM core.users u
LEFT JOIN core.drivers d ON u.driver_id = d.driver_id
WHERE u.driver_id IS NOT NULL AND d.driver_id IS NULL

UNION ALL

SELECT 
    'shipments with invalid warehouse_id',
    COUNT(*)
FROM core.shipments s
LEFT JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
WHERE s.warehouse_id IS NOT NULL AND w.warehouse_id IS NULL

UNION ALL

SELECT 
    'shipments with invalid vehicle_id',
    COUNT(*)
FROM core.shipments s
LEFT JOIN core.vehicles v ON s.vehicle_id = v.vehicle_id
WHERE s.vehicle_id IS NOT NULL AND v.vehicle_id IS NULL

UNION ALL

SELECT 
    'shipments with invalid driver_id',
    COUNT(*)
FROM core.shipments s
LEFT JOIN core.drivers d ON s.driver_id = d.driver_id
WHERE s.driver_id IS NOT NULL AND d.driver_id IS NULL;

-- Verify data integrity
SELECT 
    'Total MSMEs' AS metric,
    COUNT(*)::TEXT AS value
FROM core.msmes

UNION ALL

SELECT 
    'Total Users',
    COUNT(*)::TEXT
FROM core.users

UNION ALL

SELECT 
    'Active Users',
    COUNT(*)::TEXT
FROM core.users
WHERE is_active = true

UNION ALL

SELECT 
    'Total Shipments',
    COUNT(*)::TEXT
FROM core.shipments

UNION ALL

SELECT 
    'Active Shipments',
    COUNT(*)::TEXT
FROM core.shipments
WHERE delivery_status IN ('pending', 'in_transit')

UNION ALL

SELECT 
    'Total Warehouses',
    COUNT(*)::TEXT
FROM warehouse.warehouses

UNION ALL

SELECT 
    'Total Vehicles',
    COUNT(*)::TEXT
FROM core.vehicles

UNION ALL

SELECT 
    'Total Drivers',
    COUNT(*)::TEXT
FROM core.drivers;

-- ============================================================================
-- SAMPLE DATA VALIDATION
-- ============================================================================

-- Check if sample users exist
SELECT 
    email,
    name,
    role,
    is_active
FROM core.users
ORDER BY created_at DESC
LIMIT 10;

-- Check if sample shipments exist
SELECT 
    shipment_id,
    delivery_status,
    priority,
    planned_dispatch_time
FROM core.shipments
ORDER BY planned_dispatch_time DESC
LIMIT 10;

-- ============================================================================
-- POST-IMPORT CLEANUP
-- ============================================================================

-- Update sequences (if needed)
-- Supabase uses gen_random_uuid() so no sequence updates needed for UUIDs

-- Analyze tables for query optimization
ANALYZE core.msmes;
ANALYZE core.vehicles;
ANALYZE core.drivers;
ANALYZE warehouse.warehouses;
ANALYZE core.users;
ANALYZE core.shipments;
ANALYZE core.shipment_items;
ANALYZE audit.audit_log;
ANALYZE audit.audit_log_staging;

SELECT 'Data import verification complete. Check counts match your source database.' AS status;
