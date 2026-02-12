# Schema Consolidation Guide

## Problem
Your database has duplicate tables in both `core` and `public` schemas:
- drivers
- vehicles  
- shipments
- users

Your backend code consistently uses `core.*` tables, so the `public.*` duplicates should be removed.

## Solution Overview

1. Check if public tables have any data
2. Migrate data from public → core (if needed)
3. Drop duplicate public tables
4. Keep marketplace tables in public schema

## Quick Start

### Option 1: Automated Check (Recommended)

Run the Node.js script to analyze and fix:

```cmd
cd msme-smart-logistics\backend
node consolidate-schema.js
```

This will:
- Check data in both schemas
- Show you what needs to be done
- Drop empty tables automatically
- Warn you if migration is needed

### Option 2: Manual SQL (Supabase Dashboard)

1. Go to Supabase Dashboard → SQL Editor
2. Run the queries from `consolidate-to-core-schema.sql`
3. Follow the step-by-step comments

## Detailed Steps

### Step 1: Check Current State

Run this query in Supabase SQL Editor:

```sql
SELECT 'public.drivers' as table_name, COUNT(*) as row_count FROM public.drivers
UNION ALL
SELECT 'public.vehicles', COUNT(*) FROM public.vehicles
UNION ALL
SELECT 'public.shipments', COUNT(*) FROM public.shipments
UNION ALL
SELECT 'public.users', COUNT(*) FROM public.users
UNION ALL
SELECT 'core.drivers', COUNT(*) FROM core.drivers
UNION ALL
SELECT 'core.vehicles', COUNT(*) FROM core.vehicles
UNION ALL
SELECT 'core.shipments', COUNT(*) FROM core.shipments
UNION ALL
SELECT 'core.users', COUNT(*) FROM core.users;
```

### Step 2: If Public Tables Are Empty

Simply drop them:

```sql
DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
```

### Step 3: If Public Tables Have Data

Use the migration script `consolidate-to-core-schema.sql` which will:
1. Copy data from public → core (avoiding duplicates)
2. Verify migration
3. Drop public tables

## What Gets Kept

These tables in `public` schema are KEPT (marketplace features):
- products
- orders
- order_items
- seller_profiles
- seller_metrics
- returns
- notifications
- inventory_movements
- stock_alerts
- stock_subscriptions
- order_status_history
- shipment_tracking_history
- vehicle_assignment_history
- warehouses (also in warehouse schema)

## Final Schema Structure

After consolidation:

```
core schema (logistics operations):
  ├── users
  ├── drivers
  ├── vehicles
  ├── shipments
  ├── shipment_items
  └── msmes

public schema (marketplace):
  ├── products
  ├── orders
  ├── seller_profiles
  └── ... (other marketplace tables)

tracking schema (real-time):
  ├── vehicle_locations
  ├── geofences
  └── ... (tracking tables)

warehouse schema:
  ├── warehouses
  ├── products
  └── stock_movements
```

## Verification

After consolidation, verify:

```sql
-- Should only show core.* tables
SELECT schemaname, tablename
FROM pg_tables
WHERE tablename IN ('drivers', 'vehicles', 'shipments', 'users')
  AND schemaname IN ('core', 'public')
ORDER BY schemaname, tablename;
```

Expected result: Only `core.*` tables, no `public.*` duplicates.

## Rollback (If Needed)

If something goes wrong, you can restore from Supabase backup:
1. Go to Supabase Dashboard → Database → Backups
2. Restore to a point before consolidation

## Impact on Application

✅ **No code changes needed** - Your backend already uses `core.*` tables
✅ **No downtime** - Migration can be done live
✅ **No data loss** - Script checks for duplicates before migrating

## Support

If you encounter issues:
1. Check the row counts before and after
2. Verify foreign key constraints
3. Test your application after consolidation
