# Quick Fix: Remove Duplicate Tables

## Problem
You have duplicate tables in `core` and `public` schemas. Your backend uses `core.*`, so we need to remove the `public.*` duplicates.

## Solution (Run in Supabase SQL Editor)

### Step 1: Check if public tables have data

```sql
SELECT 'public.drivers' as table_name, COUNT(*) as rows FROM public.drivers
UNION ALL
SELECT 'public.vehicles', COUNT(*) FROM public.vehicles
UNION ALL
SELECT 'public.shipments', COUNT(*) FROM public.shipments
UNION ALL
SELECT 'public.users', COUNT(*) FROM public.users;
```

### Step 2A: If all counts are 0 (empty tables)

Just drop them:

```sql
DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
```

Done! ✅

### Step 2B: If any table has data

First, migrate the data to core schema:

```sql
-- Migrate users
INSERT INTO core.users 
SELECT * FROM public.users pu
WHERE NOT EXISTS (
  SELECT 1 FROM core.users cu WHERE cu.user_id = pu.user_id
);

-- Migrate drivers
INSERT INTO core.drivers 
SELECT * FROM public.drivers pd
WHERE NOT EXISTS (
  SELECT 1 FROM core.drivers cd WHERE cd.driver_id = pd.driver_id
);

-- Migrate vehicles
INSERT INTO core.vehicles 
SELECT * FROM public.vehicles pv
WHERE NOT EXISTS (
  SELECT 1 FROM core.vehicles cv WHERE cv.vehicle_id = pv.vehicle_id
);

-- Migrate shipments
INSERT INTO core.shipments 
SELECT * FROM public.shipments ps
WHERE NOT EXISTS (
  SELECT 1 FROM core.shipments cs WHERE cs.shipment_id = ps.shipment_id
);
```

Then verify:

```sql
SELECT 'core.drivers' as table_name, COUNT(*) as rows FROM core.drivers
UNION ALL
SELECT 'core.vehicles', COUNT(*) FROM core.vehicles
UNION ALL
SELECT 'core.shipments', COUNT(*) FROM core.shipments
UNION ALL
SELECT 'core.users', COUNT(*) FROM core.users;
```

Finally, drop the public tables:

```sql
DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
```

### Step 3: Verify cleanup

```sql
SELECT schemaname, tablename, 
       pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE tablename IN ('drivers', 'vehicles', 'shipments', 'users')
ORDER BY schemaname, tablename;
```

You should only see `core.*` tables now.

## What This Does

- ✅ Removes duplicate tables from public schema
- ✅ Keeps all data in core schema (where your backend looks)
- ✅ Keeps marketplace tables in public (products, orders, etc.)
- ✅ No code changes needed

## After Running

Your schema will be clean:
- `core.*` = logistics operations (drivers, vehicles, shipments, users)
- `public.*` = marketplace features (products, orders, sellers)
- `tracking.*` = real-time tracking
- `warehouse.*` = warehouse management
