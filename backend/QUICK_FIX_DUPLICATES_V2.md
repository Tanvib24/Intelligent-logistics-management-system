# Quick Fix: Remove Duplicate Tables (Updated)

## Problem
The tables in `core` and `public` schemas have different structures. We need to check the actual columns first.

## Step 1: Check Table Structures

Run this in Supabase SQL Editor to see what columns each table has:

```sql
-- Check core.users columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'users'
ORDER BY ordinal_position;

-- Check public.users columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'users'
ORDER BY ordinal_position;

-- Check core.drivers columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'drivers'
ORDER BY ordinal_position;

-- Check public.drivers columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'drivers'
ORDER BY ordinal_position;

-- Check core.vehicles columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'vehicles'
ORDER BY ordinal_position;

-- Check public.vehicles columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'vehicles'
ORDER BY ordinal_position;

-- Check core.shipments columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'shipments'
ORDER BY ordinal_position;

-- Check public.shipments columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'shipments'
ORDER BY ordinal_position;
```

## Step 2: Check if public tables have data

```sql
SELECT 'public.drivers' as table_name, COUNT(*) as rows FROM public.drivers
UNION ALL
SELECT 'public.vehicles', COUNT(*) FROM public.vehicles
UNION ALL
SELECT 'public.shipments', COUNT(*) FROM public.shipments
UNION ALL
SELECT 'public.users', COUNT(*) FROM public.users;
```

## Step 3: Simple Solution (If public tables are empty)

If all counts from Step 2 are 0, just drop them:

```sql
DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.shipments CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
```

Done! ✅

## Step 4: If public tables have data

Send me the output from Step 1 and Step 2, and I'll create a custom migration script that matches your exact table structures.

## Why This Happened

The `public` schema tables were likely created by a different migration or have evolved separately from the `core` schema tables. Your backend uses `core.*` tables, so we just need to safely remove the `public.*` duplicates.
