# Supabase Setup - Quick Action Guide

## Issue
You can't see tables in Supabase because the migration SQL scripts haven't been run yet in Supabase's web interface.

## Solution: Run Migration Scripts in Supabase SQL Editor

### Step 1: Open Supabase SQL Editor
Click this link: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/sql/new

### Step 2: Run First Migration Script

1. Open this file in your editor: `backend/supabase-migration/01_create_schemas_and_core_tables.sql`
2. **Select ALL content** (Ctrl+A)
3. **Copy** (Ctrl+C)
4. Go back to Supabase SQL Editor
5. **Paste** into the editor (Ctrl+V)
6. Click **RUN** button (or press Ctrl+Enter)
7. Wait ~10 seconds
8. You should see: "Core schema and tables created successfully!"

### Step 3: Run Second Migration Script

1. **Clear the SQL Editor** (select all and delete)
2. Open this file: `backend/supabase-migration/02_create_tracking_schema.sql`
3. **Select ALL content** (Ctrl+A)
4. **Copy** (Ctrl+C)
5. Go back to Supabase SQL Editor
6. **Paste** (Ctrl+V)
7. Click **RUN**
8. Wait ~5 seconds
9. You should see: "Tracking schema created successfully!"

### Step 4: Verify Tables Are Created

Go to Table Editor: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/editor

You should now see 13 tables organized in 4 schemas:
- **core**: msmes, users, drivers, vehicles, shipments, shipment_items
- **warehouse**: warehouses
- **audit**: audit_log, audit_log_staging
- **tracking**: geofences, geofence_events, tracking_sessions, vehicle_locations

## Why Can't We Run This Automatically?

The connection error (`ENOTFOUND db.hrawioxahfinjocdyelg.supabase.co`) suggests:
1. Network/firewall blocking the connection
2. DNS resolution issue
3. Need to use Supabase's web interface instead

The web interface always works because it goes through Supabase's API gateway.

## Next Steps After Migration

Once tables are visible in Supabase:

1. **Update Backend Configuration**:
   ```powershell
   # Edit these files and add your password:
   # backend/api-server/.env
   # backend/agents-service/.env
   
   DB_HOST=db.hrawioxahfinjocdyelg.supabase.co
   DB_PORT=5432
   DB_NAME=postgres
   DB_USER=postgres
   DB_PASSWORD=Maheen@2115
   ```

2. **Test Connection** (optional - if network allows):
   ```powershell
   cd msme-smart-logistics/backend
   $env:DB_PASSWORD="Maheen@2115"; node check-supabase-tables.js
   ```

3. **Start Backend**:
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm start
   ```

## Troubleshooting

### "Schema already exists" error
This is fine - it means you ran the script before. The scripts are idempotent (safe to run multiple times).

### "Trigger already exists" error
This is also fine - the scripts handle this with `DROP TRIGGER IF EXISTS`.

### Still can't see tables
1. Refresh the Table Editor page
2. Check the schema dropdown - make sure you're looking at the right schema (core, warehouse, audit, or tracking)
3. Try running the verification query in SQL Editor:
   ```sql
   SELECT table_schema, table_name 
   FROM information_schema.tables 
   WHERE table_schema IN ('core', 'warehouse', 'audit', 'tracking')
   ORDER BY table_schema, table_name;
   ```

## Summary

The migration scripts are ready - they just need to be run in Supabase's web interface. This is a 5-minute manual process that creates all 13 tables with proper schemas, indexes, and triggers.
