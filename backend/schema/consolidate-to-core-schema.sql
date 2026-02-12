-- ============================================
-- SCHEMA CONSOLIDATION: Move Everything to CORE
-- ============================================
-- This script consolidates duplicate tables from public schema to core schema
-- Your backend already uses core.* tables, so we'll migrate any data from public
-- and drop the duplicate public tables

-- STEP 1: Check for data in public schema tables
-- Run these queries first to see if there's data to migrate

SELECT 'public.drivers' as table_name, COUNT(*) as row_count FROM public.drivers
UNION ALL
SELECT 'public.vehicles', COUNT(*) FROM public.vehicles
UNION ALL
SELECT 'public.shipments', COUNT(*) FROM public.shipments
UNION ALL
SELECT 'public.users', COUNT(*) FROM public.users;

-- STEP 2: Migrate data from public to core (if needed)
-- Only run these if the counts above show data in public schema

-- Migrate users (if not already in core)
INSERT INTO core.users (
  user_id, name, email, password_hash, role, phone, 
  driver_id, msme_id, created_at, updated_at
)
SELECT 
  user_id, name, email, password_hash, role, phone,
  driver_id, msme_id, created_at, updated_at
FROM public.users pu
WHERE NOT EXISTS (
  SELECT 1 FROM core.users cu WHERE cu.user_id = pu.user_id
);

-- Migrate drivers (if not already in core)
INSERT INTO core.drivers (
  driver_id, vehicle_id, license_number, license_expiry,
  availability_status, current_location, created_at, updated_at
)
SELECT 
  driver_id, vehicle_id, license_number, license_expiry,
  availability_status, current_location, created_at, updated_at
FROM public.drivers pd
WHERE NOT EXISTS (
  SELECT 1 FROM core.drivers cd WHERE cd.driver_id = pd.driver_id
);

-- Migrate vehicles (if not already in core)
INSERT INTO core.vehicles (
  vehicle_id, type, capacity_kg, registration_number,
  insurance_expiry, last_maintenance, status, created_at, updated_at
)
SELECT 
  vehicle_id, type, capacity_kg, registration_number,
  insurance_expiry, last_maintenance, status, created_at, updated_at
FROM public.vehicles pv
WHERE NOT EXISTS (
  SELECT 1 FROM core.vehicles cv WHERE cv.vehicle_id = pv.vehicle_id
);

-- Migrate shipments (if not already in core)
INSERT INTO core.shipments (
  shipment_id, warehouse_id, buyer_msme_id, driver_id, vehicle_id,
  pickup_location, delivery_location, pickup_lat, pickup_lng,
  delivery_lat, delivery_lng, priority, planned_dispatch_time,
  planned_eta, actual_dispatch_time, actual_eta, delivery_status,
  created_at, updated_at
)
SELECT 
  shipment_id, warehouse_id, buyer_msme_id, driver_id, vehicle_id,
  pickup_location, delivery_location, pickup_lat, pickup_lng,
  delivery_lat, delivery_lng, priority, planned_dispatch_time,
  planned_eta, actual_dispatch_time, actual_eta, delivery_status,
  created_at, updated_at
FROM public.shipments ps
WHERE NOT EXISTS (
  SELECT 1 FROM core.shipments cs WHERE cs.shipment_id = ps.shipment_id
);

-- STEP 3: Verify migration
SELECT 'core.drivers' as table_name, COUNT(*) as row_count FROM core.drivers
UNION ALL
SELECT 'core.vehicles', COUNT(*) FROM core.vehicles
UNION ALL
SELECT 'core.shipments', COUNT(*) FROM core.shipments
UNION ALL
SELECT 'core.users', COUNT(*) FROM core.users;

-- STEP 4: Drop duplicate tables from public schema
-- WARNING: Only run this after verifying data migration!
-- Uncomment these lines when ready:

-- DROP TABLE IF EXISTS public.drivers CASCADE;
-- DROP TABLE IF EXISTS public.vehicles CASCADE;
-- DROP TABLE IF EXISTS public.shipments CASCADE;
-- DROP TABLE IF EXISTS public.users CASCADE;

-- STEP 5: Keep marketplace tables in public schema
-- These are separate from core logistics and should stay:
-- - public.products
-- - public.orders
-- - public.order_items
-- - public.seller_profiles
-- - public.seller_metrics
-- - public.returns
-- - public.notifications
-- - public.inventory_movements
-- - public.stock_alerts
-- - public.stock_subscriptions
-- - public.order_status_history
-- - public.shipment_tracking_history
-- - public.vehicle_assignment_history

-- STEP 6: Create views for backward compatibility (optional)
-- If any external tools reference public.drivers, etc., create views:

-- CREATE OR REPLACE VIEW public.drivers_view AS SELECT * FROM core.drivers;
-- CREATE OR REPLACE VIEW public.vehicles_view AS SELECT * FROM core.vehicles;
-- CREATE OR REPLACE VIEW public.shipments_view AS SELECT * FROM core.shipments;
-- CREATE OR REPLACE VIEW public.users_view AS SELECT * FROM core.users;

-- ============================================
-- SUMMARY
-- ============================================
-- After running this script:
-- 1. All logistics data is in core schema
-- 2. Marketplace data remains in public schema
-- 3. No duplicate tables
-- 4. Backend code continues to work (already uses core.*)
