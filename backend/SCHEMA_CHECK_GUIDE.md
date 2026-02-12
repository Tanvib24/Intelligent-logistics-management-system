# Database Schema Check Guide

## Issue
The connection pooler is timing out from your local machine. This is common with Supabase poolers.

## Solution: Use Supabase SQL Editor (Easiest Method)

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project: `hrawioxahfinjocdyelg`

### Step 2: Open SQL Editor
1. Click on "SQL Editor" in the left sidebar
2. Click "New Query"

### Step 3: Run Schema Check Queries

Copy and paste these queries one by one:

#### Query 1: List All Schemas
```sql
SELECT schema_name 
FROM information_schema.schemata 
WHERE schema_name NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
ORDER BY schema_name;
```

#### Query 2: List All Tables
```sql
SELECT 
    schemaname as schema,
    tablename as table_name,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY schemaname, tablename;
```

#### Query 3: Get All Columns (Complete Schema)
```sql
SELECT 
    table_schema,
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
ORDER BY table_schema, table_name, ordinal_position;
```

#### Query 4: Primary Keys
```sql
SELECT 
    tc.table_schema,
    tc.table_name,
    kcu.column_name,
    tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
WHERE tc.constraint_type = 'PRIMARY KEY'
    AND tc.table_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY tc.table_schema, tc.table_name;
```

#### Query 5: Foreign Keys
```sql
SELECT 
    tc.table_schema,
    tc.table_name,
    kcu.column_name,
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY tc.table_schema, tc.table_name;
```

#### Query 6: Row Counts
```sql
SELECT 
    schemaname,
    relname as table_name,
    n_live_tup as row_count
FROM pg_stat_user_tables
ORDER BY schemaname, relname;
```

## Alternative: Fix Connection Pooler Access

If you want to use the Node.js script, you may need to:

1. **Check Supabase Network Settings**:
   - Go to Project Settings → Database
   - Check if "Connection Pooling" is enabled
   - Verify your IP is not blocked

2. **Use Direct Connection** (if pooler doesn't work):
   - Get your direct connection string from Supabase Dashboard
   - Project Settings → Database → Connection String → Direct Connection
   - Update DATABASE_HOST and DATABASE_PORT in .env

3. **Check Firewall**:
   - Your network/firewall might be blocking port 6543
   - Try from a different network or use VPN

## Quick Check: What You Should See

Expected schemas:
- `core` - Main application tables (users, warehouses, vehicles, etc.)
- `tracking` - Real-time tracking data
- `monitoring` - System monitoring and alerts
- `auth` - Supabase authentication (managed by Supabase)
- `public` - Default PostgreSQL schema

Expected core tables:
- core.users
- core.warehouses
- core.vehicles
- core.drivers
- core.shipments
- core.msme_businesses
- And more...
