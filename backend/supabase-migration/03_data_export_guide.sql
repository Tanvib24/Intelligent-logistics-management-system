-- ============================================================================
-- Supabase Migration Script 3: Data Export from Local PostgreSQL
-- ============================================================================
-- This script helps export data from your local PostgreSQL database
-- Run this on your LOCAL PostgreSQL database to export data as CSV
-- ============================================================================

-- ============================================================================
-- EXPORT DATA TO CSV FILES
-- ============================================================================
-- Run these commands in your local PostgreSQL database
-- The CSV files will be created in the PostgreSQL data directory
-- You may need to adjust the file paths based on your system

-- Export MSMEs
COPY core.msmes TO 'C:/temp/msmes.csv' WITH CSV HEADER;

-- Export Vehicles
COPY core.vehicles TO 'C:/temp/vehicles.csv' WITH CSV HEADER;

-- Export Drivers
COPY core.drivers TO 'C:/temp/drivers.csv' WITH CSV HEADER;

-- Export Warehouses
COPY warehouse.warehouses TO 'C:/temp/warehouses.csv' WITH CSV HEADER;

-- Export Users
COPY core.users TO 'C:/temp/users.csv' WITH CSV HEADER;

-- Export Shipments
COPY core.shipments TO 'C:/temp/shipments.csv' WITH CSV HEADER;

-- Export Shipment Items
COPY core.shipment_items TO 'C:/temp/shipment_items.csv' WITH CSV HEADER;

-- Export Audit Log (optional - may be large)
COPY audit.audit_log TO 'C:/temp/audit_log.csv' WITH CSV HEADER;

-- Export Audit Log Staging (if exists)
COPY audit.audit_log_staging TO 'C:/temp/audit_log_staging.csv' WITH CSV HEADER;

-- ============================================================================
-- EXPORT TRACKING DATA (if exists)
-- ============================================================================

-- Export Geofences
COPY tracking.geofences TO 'C:/temp/geofences.csv' WITH CSV HEADER;

-- Export Tracking Sessions
COPY tracking.tracking_sessions TO 'C:/temp/tracking_sessions.csv' WITH CSV HEADER;

-- Export Vehicle Locations (may be very large - consider filtering by date)
COPY (
    SELECT * FROM tracking.vehicle_locations 
    WHERE timestamp > CURRENT_TIMESTAMP - INTERVAL '30 days'
) TO 'C:/temp/vehicle_locations.csv' WITH CSV HEADER;

-- Export Geofence Events
COPY (
    SELECT * FROM tracking.geofence_events 
    WHERE timestamp > CURRENT_TIMESTAMP - INTERVAL '30 days'
) TO 'C:/temp/geofence_events.csv' WITH CSV HEADER;

-- ============================================================================
-- VERIFICATION QUERIES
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

-- ============================================================================
-- NOTES
-- ============================================================================
-- 1. Adjust file paths based on your operating system
-- 2. Ensure PostgreSQL has write permissions to the target directory
-- 3. For large tables, consider exporting in batches
-- 4. Verify row counts match after import to Supabase
-- 5. Keep CSV files secure as they contain sensitive data (passwords, etc.)
-- ============================================================================

SELECT 'Data export queries ready. Adjust file paths and run individually.' AS status;
