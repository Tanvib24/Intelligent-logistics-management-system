# Supabase Migration - Trigger Error Fixed

## Issue
When running the migration scripts, you encountered this error:
```
Error: Failed to run sql query: ERROR: 42710: trigger "trigger_update_shipments_updated_at" for relation "shipments" already exists
```

## Root Cause
The migration scripts were not fully idempotent. If you ran them partially or multiple times, the `CREATE TRIGGER` statements would fail because the triggers already existed.

## Solution Applied
Updated both migration scripts to include `DROP TRIGGER IF EXISTS` statements before creating triggers. This makes the scripts safe to run multiple times.

### Files Updated

#### 1. `backend/supabase-migration/01_create_schemas_and_core_tables.sql`
Added DROP statements for 3 triggers:
- `trigger_update_shipments_updated_at`
- `trigger_update_users_updated_at`
- `trigger_enforce_audit_log_immutability`

#### 2. `backend/supabase-migration/02_create_tracking_schema.sql`
Added DROP statements for 2 triggers:
- `trigger_update_geofences_updated_at`
- `trigger_update_tracking_sessions_updated_at`

## How to Use

### Option 1: Fresh Start (Recommended if no data yet)
If you haven't imported any data yet, you can drop and recreate everything:

```sql
-- Run this in Supabase SQL Editor to start fresh
DROP SCHEMA IF EXISTS core CASCADE;
DROP SCHEMA IF EXISTS warehouse CASCADE;
DROP SCHEMA IF EXISTS audit CASCADE;
DROP SCHEMA IF EXISTS tracking CASCADE;
```

Then run the migration scripts normally:
1. Run `01_create_schemas_and_core_tables.sql`
2. Run `02_create_tracking_schema.sql`

### Option 2: Re-run Scripts (Safe with existing data)
The updated scripts are now idempotent. You can simply re-run them:

1. Open Supabase SQL Editor: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/sql/new
2. Copy and paste the UPDATED `01_create_schemas_and_core_tables.sql`
3. Click Run
4. Copy and paste the UPDATED `02_create_tracking_schema.sql`
5. Click Run

The scripts will now:
- Create tables only if they don't exist (`CREATE TABLE IF NOT EXISTS`)
- Create indexes only if they don't exist (`CREATE INDEX IF NOT EXISTS`)
- Drop and recreate triggers (safe operation)
- Drop and recreate functions (`CREATE OR REPLACE FUNCTION`)

## Verification

After running the scripts, verify everything is created:

```sql
-- Check all tables exist
SELECT 
    table_schema,
    table_name
FROM information_schema.tables
WHERE table_schema IN ('core', 'warehouse', 'audit', 'tracking')
AND table_type = 'BASE TABLE'
ORDER BY table_schema, table_name;
```

Expected: **13 tables**

```sql
-- Check all triggers exist
SELECT 
    trigger_schema,
    trigger_name,
    event_object_table
FROM information_schema.triggers
WHERE trigger_schema IN ('core', 'audit', 'tracking')
ORDER BY trigger_schema, event_object_table, trigger_name;
```

Expected: **5 triggers**

## What Changed

### Before (Would Fail on Re-run)
```sql
CREATE TRIGGER trigger_update_shipments_updated_at
    BEFORE UPDATE ON core.shipments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

### After (Safe to Re-run)
```sql
DROP TRIGGER IF EXISTS trigger_update_shipments_updated_at ON core.shipments;
CREATE TRIGGER trigger_update_shipments_updated_at
    BEFORE UPDATE ON core.shipments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

## Next Steps

1. ✅ Re-run the updated migration scripts
2. ✅ Verify all tables and triggers are created
3. ✅ Update `.env` files with Supabase credentials
4. ✅ Run validation: `node validate-supabase-connection.js`
5. ✅ Start backend services

The migration is now fully idempotent and safe to run multiple times!
