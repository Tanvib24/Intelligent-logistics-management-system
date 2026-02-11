# 🚀 Supabase Database Setup Instructions

## ✅ Current Status
Your project is **connected to Supabase** but the database schema needs to be set up.

**Project URL**: https://hrawioxahfinjocdyelg.supabase.co  
**Database Password**: `IntelligentLogistics@12345`

---

## 📋 Step-by-Step Setup Guide

### Step 1: Access Supabase Dashboard

1. Open your browser and go to: **https://hrawioxahfinjocdyelg.supabase.co**
2. Log in with your Supabase account credentials
3. You should see your project dashboard

### Step 2: Open SQL Editor

1. In the left sidebar, click on **"SQL Editor"** (icon looks like `</>`)
2. Click **"New Query"** button (top right)

### Step 3: Run Migration Scripts (In Order)

You need to run 3 SQL scripts in the following order:

---

#### 🔹 Script 1: Core Schema and Tables

**File**: `backend/supabase-migration/01_create_schemas_and_core_tables.sql`

**What it does**:
- Creates schemas: `core`, `warehouse`, `audit`
- Creates tables: `msmes`, `vehicles`, `drivers`, `warehouses`, `shipments`, `users`, `audit_log`
- Adds indexes for performance
- Sets up triggers for data integrity

**How to run**:
1. Open the file: `msme-smart-logistics/backend/supabase-migration/01_create_schemas_and_core_tables.sql`
2. Copy the **entire file content** (Ctrl+A, Ctrl+C)
3. Paste into Supabase SQL Editor
4. Click **"Run"** button (or press Ctrl+Enter)
5. Wait for success message: ✅ "Success. No rows returned"

---

#### 🔹 Script 2: Tracking Schema

**File**: `backend/supabase-migration/02_create_tracking_schema.sql`

**What it does**:
- Creates `tracking` schema for real-time GPS tracking
- Creates tables: `vehicle_locations`, `geofences`, `geofence_events`, `routes`
- Enables PostGIS extension for geospatial queries
- Adds geofencing and route optimization tables

**How to run**:
1. Open the file: `msme-smart-logistics/backend/supabase-migration/02_create_tracking_schema.sql`
2. Copy the **entire file content**
3. Paste into Supabase SQL Editor (new query)
4. Click **"Run"** button
5. Wait for success message

---

#### 🔹 Script 3: Agent State Schema

**File**: `backend/schema/agent-state-schema.sql`

**What it does**:
- Creates `agent_state` schema for AI agent management
- Creates tables: `agent_states`, `agent_events`, `agent_metrics`
- Sets up monitoring, exception resolution, and audit agent tables

**How to run**:
1. Open the file: `msme-smart-logistics/backend/schema/agent-state-schema.sql`
2. Copy the **entire file content**
3. Paste into Supabase SQL Editor (new query)
4. Click **"Run"** button
5. Wait for success message

---

### Step 4: Verify Schema Setup

After running all 3 scripts, verify the setup:

**Option A: Using Supabase Dashboard**
1. Click **"Table Editor"** in the left sidebar
2. You should see schemas: `core`, `warehouse`, `tracking`, `audit`, `agent_state`
3. Expand each schema to see tables

**Option B: Using Test Script**
```powershell
cd msme-smart-logistics\backend
node test-supabase-connection.js
```

Expected output:
```
✓ Connected to Supabase!
✓ Found schemas:
  - audit
  - core
  - tracking
  - warehouse
```

---

## 🎯 What Each Schema Contains

### `core` Schema
- `msmes` - Business entities
- `vehicles` - Fleet vehicles
- `drivers` - Driver information
- `shipments` - Shipment tracking
- `shipment_items` - Shipment line items
- `users` - User accounts and authentication

### `warehouse` Schema
- `warehouses` - Warehouse locations and inventory

### `tracking` Schema
- `vehicle_locations` - Real-time GPS tracking
- `geofences` - Geofence definitions
- `geofence_events` - Geofence entry/exit events
- `routes` - Route definitions and optimization

### `audit` Schema
- `audit_log` - Immutable audit trail
- `audit_log_staging` - Staging for bulk imports

### `agent_state` Schema
- `agent_states` - AI agent state management
- `agent_events` - Agent event history
- `agent_metrics` - Agent performance metrics

---

## 🔍 Troubleshooting

### Error: "extension postgis does not exist"
**Solution**: PostGIS is automatically available in Supabase. If you see this error, try:
1. Run: `CREATE EXTENSION IF NOT EXISTS postgis;` separately first
2. Then run the tracking schema script

### Error: "permission denied for schema"
**Solution**: You're logged in as `postgres` user which has full permissions. This shouldn't happen.

### Error: "relation already exists"
**Solution**: The script uses `IF NOT EXISTS` clauses, so it's safe to re-run. The error is just informational.

### Connection Test Fails
**Solution**: 
1. Check if your Supabase project is paused (free tier pauses after inactivity)
2. Go to dashboard and click "Resume Project"
3. Wait 30 seconds and try again

---

## ✅ After Setup is Complete

Once all schemas are set up, you can:

### 1. Start Backend Services

```powershell
# Terminal 1: API Server
cd msme-smart-logistics\backend\api-server
npm start

# Terminal 2: Agents Service
cd msme-smart-logistics\backend\agents-service
npm start
```

### 2. Start Frontend

```powershell
# Terminal 3: Frontend
cd msme-smart-logistics\frontend
npm run dev
```

### 3. Access the Application

- Frontend: http://localhost:5173
- API Server: http://localhost:3000
- Supabase Dashboard: https://hrawioxahfinjocdyelg.supabase.co

---

## 📊 Database Features Enabled

After setup, you'll have:

✅ **User Authentication** - JWT-based auth with role-based access  
✅ **Fleet Management** - Vehicles, drivers, warehouses  
✅ **Shipment Tracking** - Real-time GPS tracking  
✅ **Geofencing** - Automated location-based alerts  
✅ **Route Optimization** - Smart route selection  
✅ **AI Agents** - Monitoring, exception resolution, audit  
✅ **Audit Trail** - Immutable event logging  
✅ **Analytics** - Dashboard metrics and KPIs  

---

## 🔐 Security Notes

- Database password is stored in `.env` files (already in `.gitignore`)
- SSL is enabled by default for all connections
- Row Level Security (RLS) can be enabled later for additional security
- Audit log is immutable (cannot be modified or deleted)

---

## 📚 Additional Resources

- **Supabase Docs**: https://supabase.com/docs
- **PostgreSQL Docs**: https://www.postgresql.org/docs/
- **PostGIS Docs**: https://postgis.net/documentation/
- **Project README**: `msme-smart-logistics/README.md`

---

## 🆘 Need Help?

If you encounter any issues:

1. Check the troubleshooting section above
2. Review the migration guide: `backend/supabase-migration/MIGRATION_GUIDE.md`
3. Test connection: `node backend/test-supabase-connection.js`
4. Check Supabase logs in the dashboard

---

**Status**: ⏳ Waiting for schema setup  
**Next Step**: Run the 3 migration scripts in Supabase SQL Editor  
**Estimated Time**: 5 minutes

