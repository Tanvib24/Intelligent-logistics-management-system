-- Fix Duplicate IDs in Database
-- This script identifies and fixes duplicate IDs in all tables

-- ============================================================================
-- STEP 1: Check for Duplicate IDs
-- ============================================================================

-- Check vehicles table
SELECT vehicle_id, COUNT(*) as count
FROM core.vehicles
GROUP BY vehicle_id
HAVING COUNT(*) > 1;

-- Check drivers table
SELECT driver_id, COUNT(*) as count
FROM core.drivers
GROUP BY driver_id
HAVING COUNT(*) > 1;

-- Check warehouses table
SELECT warehouse_id, COUNT(*) as count
FROM warehouse.warehouses
GROUP BY warehouse_id
HAVING COUNT(*) > 1;

-- Check shipments table
SELECT shipment_id, COUNT(*) as count
FROM core.shipments
GROUP BY shipment_id
HAVING COUNT(*) > 1;

-- Check users table
SELECT user_id, COUNT(*) as count
FROM core.users
GROUP BY user_id
HAVING COUNT(*) > 1;

-- Check msmes table
SELECT msme_id, COUNT(*) as count
FROM core.msmes
GROUP BY msme_id
HAVING COUNT(*) > 1;

-- ============================================================================
-- STEP 2: Fix Duplicate IDs (if found)
-- ============================================================================

-- IMPORTANT: Before running these fixes, backup your database!
-- pg_dump -U postgres -d logistics_core1 > backup_before_fix.sql

-- Fix duplicate vehicles (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT vehicle_id, 
         ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY vehicle_id) as rn,
         ctid
  FROM core.vehicles
)
UPDATE core.vehicles
SET vehicle_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- Fix duplicate drivers (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT driver_id, 
         ROW_NUMBER() OVER (PARTITION BY driver_id ORDER BY driver_id) as rn,
         ctid
  FROM core.drivers
)
UPDATE core.drivers
SET driver_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- Fix duplicate warehouses (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT warehouse_id, 
         ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY warehouse_id) as rn,
         ctid
  FROM warehouse.warehouses
)
UPDATE warehouse.warehouses
SET warehouse_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- Fix duplicate shipments (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT shipment_id, 
         ROW_NUMBER() OVER (PARTITION BY shipment_id ORDER BY shipment_id) as rn,
         ctid
  FROM core.shipments
)
UPDATE core.shipments
SET shipment_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- Fix duplicate users (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT user_id, 
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY user_id) as rn,
         ctid
  FROM core.users
)
UPDATE core.users
SET user_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- Fix duplicate msmes (keeps first, updates rest with new UUIDs)
WITH duplicates AS (
  SELECT msme_id, 
         ROW_NUMBER() OVER (PARTITION BY msme_id ORDER BY msme_id) as rn,
         ctid
  FROM core.msmes
)
UPDATE core.msmes
SET msme_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);

-- ============================================================================
-- STEP 3: Verify Primary Key Constraints
-- ============================================================================

-- Check if primary key constraints exist
SELECT 
    tc.table_schema, 
    tc.table_name, 
    tc.constraint_name,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
WHERE tc.constraint_type = 'PRIMARY KEY'
    AND tc.table_schema IN ('core', 'warehouse')
ORDER BY tc.table_schema, tc.table_name;

-- ============================================================================
-- STEP 4: Add Primary Key Constraints (if missing)
-- ============================================================================

-- Add primary key to vehicles if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'core' 
        AND table_name = 'vehicles' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE core.vehicles ADD PRIMARY KEY (vehicle_id);
    END IF;
END $$;

-- Add primary key to drivers if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'core' 
        AND table_name = 'drivers' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE core.drivers ADD PRIMARY KEY (driver_id);
    END IF;
END $$;

-- Add primary key to warehouses if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'warehouse' 
        AND table_name = 'warehouses' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE warehouse.warehouses ADD PRIMARY KEY (warehouse_id);
    END IF;
END $$;

-- Add primary key to shipments if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'core' 
        AND table_name = 'shipments' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE core.shipments ADD PRIMARY KEY (shipment_id);
    END IF;
END $$;

-- Add primary key to users if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'core' 
        AND table_name = 'users' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE core.users ADD PRIMARY KEY (user_id);
    END IF;
END $$;

-- Add primary key to msmes if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'core' 
        AND table_name = 'msmes' 
        AND constraint_type = 'PRIMARY KEY'
    ) THEN
        ALTER TABLE core.msmes ADD PRIMARY KEY (msme_id);
    END IF;
END $$;

-- ============================================================================
-- STEP 5: Final Verification
-- ============================================================================

-- Count total rows in each table
SELECT 'vehicles' as table_name, COUNT(*) as total_rows FROM core.vehicles
UNION ALL
SELECT 'drivers', COUNT(*) FROM core.drivers
UNION ALL
SELECT 'warehouses', COUNT(*) FROM warehouse.warehouses
UNION ALL
SELECT 'shipments', COUNT(*) FROM core.shipments
UNION ALL
SELECT 'users', COUNT(*) FROM core.users
UNION ALL
SELECT 'msmes', COUNT(*) FROM core.msmes;

-- Verify no duplicates remain
SELECT 'vehicles' as table_name, 
       COUNT(*) as total_rows,
       COUNT(DISTINCT vehicle_id) as unique_ids
FROM core.vehicles
UNION ALL
SELECT 'drivers', COUNT(*), COUNT(DISTINCT driver_id) FROM core.drivers
UNION ALL
SELECT 'warehouses', COUNT(*), COUNT(DISTINCT warehouse_id) FROM warehouse.warehouses
UNION ALL
SELECT 'shipments', COUNT(*), COUNT(DISTINCT shipment_id) FROM core.shipments
UNION ALL
SELECT 'users', COUNT(*), COUNT(DISTINCT user_id) FROM core.users
UNION ALL
SELECT 'msmes', COUNT(*), COUNT(DISTINCT msme_id) FROM core.msmes;
