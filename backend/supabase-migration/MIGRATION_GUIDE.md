# Supabase Migration Guide

## Overview

This guide walks you through migrating from local PostgreSQL to Supabase as a **drop-in replacement**. The schema, tables, and relations remain EXACTLY the same. No code changes required.

## Prerequisites

- Existing local PostgreSQL database with data
- Supabase project created (free tier works)
- Access to Supabase SQL Editor
- Node.js installed (for validation scripts)

## Migration Steps

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for project to be provisioned (~2 minutes)
4. Note your project credentials

### Step 2: Get Supabase Database Credentials

1. Go to **Project Settings** → **Database**
2. Find the **Connection string** section
3. Copy these values:
   - **Host**: `db.xxxxx.supabase.co`
   - **Port**: `5432`
   - **Database**: `postgres`
   - **User**: `postgres`
   - **Password**: Click "Reset database password" if needed

### Step 3: Run Schema Migration Scripts

Run these scripts **in order** in Supabase SQL Editor:

#### 3.1 Create Core Schema and Tables

```bash
# In Supabase Dashboard → SQL Editor → New Query
# Copy and paste contents of: 01_create_schemas_and_core_tables.sql
# Click "Run"
```

**Expected output**: "Core schema and tables created successfully!"

#### 3.2 Create Tracking Schema (with PostGIS)

```bash
# In Supabase SQL Editor → New Query
# Copy and paste contents of: 02_create_tracking_schema.sql
# Click "Run"
```

**Expected output**: "Tracking schema created successfully!"

**Note**: PostGIS extension is pre-installed in Supabase, so this should work without issues.

### Step 4: Export Data from Local PostgreSQL

#### Option A: Using psql (Recommended)

```powershell
# Export each table to CSV
psql -U postgres -d logistics_core1 -c "\COPY core.msmes TO 'C:/temp/msmes.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.vehicles TO 'C:/temp/vehicles.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.drivers TO 'C:/temp/drivers.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY warehouse.warehouses TO 'C:/temp/warehouses.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.users TO 'C:/temp/users.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.shipments TO 'C:/temp/shipments.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.shipment_items TO 'C:/temp/shipment_items.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY audit.audit_log TO 'C:/temp/audit_log.csv' CSV HEADER"
```

#### Option B: Using SQL Script

See `03_data_export_guide.sql` for detailed export queries.

### Step 5: Import Data to Supabase

#### Option A: Supabase Dashboard (Small datasets < 1000 rows)

1. Go to **Table Editor** in Supabase Dashboard
2. Select the table (e.g., `core.msmes`)
3. Click **Insert** → **Import data from CSV**
4. Upload your CSV file
5. Repeat for each table **in this order**:
   1. `core.msmes`
   2. `core.vehicles`
   3. `core.drivers`
   4. `warehouse.warehouses`
   5. `core.users`
   6. `core.shipments`
   7. `core.shipment_items`
   8. `audit.audit_log`

#### Option B: psql Command Line (Large datasets)

```powershell
# Set your Supabase connection string
$SUPABASE_URL = "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"

# Import in correct order (respects foreign keys)
psql $SUPABASE_URL -c "\COPY core.msmes FROM 'C:/temp/msmes.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.vehicles FROM 'C:/temp/vehicles.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.drivers FROM 'C:/temp/drivers.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY warehouse.warehouses FROM 'C:/temp/warehouses.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.users FROM 'C:/temp/users.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.shipments FROM 'C:/temp/shipments.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.shipment_items FROM 'C:/temp/shipment_items.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY audit.audit_log FROM 'C:/temp/audit_log.csv' CSV HEADER"
```

### Step 6: Verify Data Import

Run verification queries in Supabase SQL Editor (see `04_data_import_guide.sql`):

```sql
-- Count records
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
SELECT 'audit_log', COUNT(*) FROM audit.audit_log;
```

**Compare counts** with your local database to ensure all data was imported.

### Step 7: Update Backend Configuration

#### 7.1 API Server Configuration

```powershell
# Navigate to api-server directory
cd msme-smart-logistics/backend/api-server

# Copy Supabase env template
copy .env.supabase.example .env

# Edit .env and fill in your Supabase credentials
notepad .env
```

Update these values in `.env`:

```env
DB_HOST=db.xxxxx.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your-supabase-database-password
```

#### 7.2 Agents Service Configuration

```powershell
# Navigate to agents-service directory
cd msme-smart-logistics/backend/agents-service

# Copy Supabase env template
copy .env.supabase.example .env

# Edit .env and fill in your Supabase credentials
notepad .env
```

Use the **same credentials** as API server.

### Step 8: Test Backend Connection

```powershell
# Test API server connection
cd msme-smart-logistics/backend/api-server
npm start
```

**Expected output**:
```
Database connection established
Database connection test successful
Server running on port 3000
```

```powershell
# Test agents service connection
cd msme-smart-logistics/backend/agents-service
npm start
```

**Expected output**:
```
Database connection established
Agents service started
```

### Step 9: Validate APIs

Run validation script:

```powershell
cd msme-smart-logistics/backend
node validate-supabase-connection.js
```

This will test:
- Database connectivity
- Schema existence
- Table counts
- Foreign key constraints
- API endpoints

### Step 10: Update Team Configuration

Share Supabase credentials with your team:

1. Create a shared `.env.supabase.example` file
2. Each team member copies to `.env`
3. All team members use **same Supabase database**
4. No code changes needed

## Rollback Plan

If you need to rollback to local PostgreSQL:

1. Keep your local PostgreSQL database running
2. Update `.env` files to use local credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=logistics_core1
   DB_USER=postgres
   DB_PASSWORD=your-local-password
   ```
3. Restart backend services

## Troubleshooting

### Connection Refused

**Problem**: `ECONNREFUSED` or `Connection refused`

**Solution**:
- Verify Supabase host is correct (should end with `.supabase.co`)
- Check if Supabase project is paused (free tier pauses after inactivity)
- Ensure port is `5432` (not `6543` which is for connection pooling)

### Authentication Failed

**Problem**: `password authentication failed`

**Solution**:
- Reset database password in Supabase Dashboard
- Ensure you're using **database password**, not project password
- Check for special characters in password (may need escaping)

### Schema Not Found

**Problem**: `schema "core" does not exist`

**Solution**:
- Run migration scripts in correct order
- Verify scripts completed successfully
- Check Supabase SQL Editor for error messages

### Foreign Key Violations

**Problem**: `violates foreign key constraint`

**Solution**:
- Import data in correct order (see Step 5)
- Verify parent records exist before importing child records
- Check for orphaned records in source database

### PostGIS Not Available

**Problem**: `type "geometry" does not exist`

**Solution**:
- PostGIS is pre-installed in Supabase
- Ensure you ran `CREATE EXTENSION IF NOT EXISTS postgis;`
- Contact Supabase support if extension is missing

## Performance Considerations

### Connection Pooling

Supabase uses PgBouncer for connection pooling. Adjust pool settings:

```env
DB_POOL_MIN=2
DB_POOL_MAX=10
```

### Query Performance

- All indexes are created by migration scripts
- Run `ANALYZE` on tables after import
- Monitor slow queries in Supabase Dashboard

### Rate Limits

Supabase free tier limits:
- 500 MB database size
- 2 GB bandwidth per month
- 50,000 monthly active users

Upgrade to Pro for higher limits.

## Security Best Practices

1. **Never commit `.env` files** with real credentials
2. **Use environment variables** in production
3. **Rotate database passwords** regularly
4. **Enable Row Level Security (RLS)** in Supabase (optional)
5. **Use SSL connections** (enabled by default in Supabase)

## Next Steps

After successful migration:

1. ✅ Test all API endpoints
2. ✅ Verify agent event processing
3. ✅ Test shipment creation flow
4. ✅ Verify dashboard data loads correctly
5. ✅ Test authentication and authorization
6. ✅ Monitor Supabase Dashboard for errors
7. ✅ Set up database backups (automatic in Supabase)

## Support

- **Supabase Docs**: https://supabase.com/docs
- **Supabase Discord**: https://discord.supabase.com
- **Project Issues**: Create issue in your repository

## Validation Checklist

- [ ] Supabase project created
- [ ] Schema migration scripts run successfully
- [ ] Data exported from local PostgreSQL
- [ ] Data imported to Supabase
- [ ] Row counts match between local and Supabase
- [ ] Backend `.env` files updated
- [ ] API server connects to Supabase
- [ ] Agents service connects to Supabase
- [ ] All API endpoints working
- [ ] Authentication working
- [ ] Shipment creation working
- [ ] Dashboard loading data
- [ ] Team members can connect

## Migration Complete! 🎉

Your application is now running on Supabase with zero code changes. The database layer has been replaced as a drop-in replacement.
