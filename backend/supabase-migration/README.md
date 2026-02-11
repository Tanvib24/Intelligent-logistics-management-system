# PostgreSQL to Supabase Migration

## Overview

This directory contains all files needed to migrate from local PostgreSQL to Supabase as a **drop-in replacement**. No code changes required.

## What's Included

### Migration Scripts (SQL)

1. **01_create_schemas_and_core_tables.sql**
   - Creates core, warehouse, and audit schemas
   - Creates all tables with exact same structure
   - Sets up indexes, constraints, and triggers
   - Run this FIRST in Supabase SQL Editor

2. **02_create_tracking_schema.sql**
   - Creates tracking schema with PostGIS support
   - Sets up geofencing and vehicle tracking tables
   - Includes spatial indexes
   - Run this SECOND in Supabase SQL Editor

3. **03_data_export_guide.sql**
   - SQL queries to export data from local PostgreSQL
   - Exports to CSV files
   - Run this on your LOCAL database

4. **04_data_import_guide.sql**
   - Instructions for importing CSV data to Supabase
   - Verification queries
   - Data integrity checks
   - Run verification queries in Supabase after import

### Configuration Files

5. **.env.supabase.example** (in api-server/)
   - Template for API server Supabase configuration
   - Copy to `.env` and fill in credentials

6. **.env.supabase.example** (in agents-service/)
   - Template for agents service Supabase configuration
   - Copy to `.env` and fill in credentials

### Documentation

7. **MIGRATION_GUIDE.md**
   - Complete step-by-step migration guide
   - Troubleshooting tips
   - Rollback instructions
   - Validation checklist

8. **README.md** (this file)
   - Quick reference guide

### Validation Tools

9. **validate-supabase-connection.js** (in backend/)
   - Automated validation script
   - Tests connection, schemas, tables, data
   - Run after migration to verify success

## Quick Start

### 1. Create Supabase Project

```bash
# Go to supabase.com and create a new project
# Wait for provisioning (~2 minutes)
# Get your database credentials from Project Settings → Database
```

### 2. Run Migration Scripts

```bash
# In Supabase SQL Editor, run in order:
# 1. Copy/paste 01_create_schemas_and_core_tables.sql → Run
# 2. Copy/paste 02_create_tracking_schema.sql → Run
```

### 3. Export Local Data

```powershell
# Export from local PostgreSQL
psql -U postgres -d logistics_core1 -c "\COPY core.msmes TO 'C:/temp/msmes.csv' CSV HEADER"
psql -U postgres -d logistics_core1 -c "\COPY core.vehicles TO 'C:/temp/vehicles.csv' CSV HEADER"
# ... (see 03_data_export_guide.sql for all tables)
```

### 4. Import to Supabase

```powershell
# Import to Supabase (replace [PASSWORD] and [HOST])
$SUPABASE_URL = "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"
psql $SUPABASE_URL -c "\COPY core.msmes FROM 'C:/temp/msmes.csv' CSV HEADER"
psql $SUPABASE_URL -c "\COPY core.vehicles FROM 'C:/temp/vehicles.csv' CSV HEADER"
# ... (see 04_data_import_guide.sql for correct order)
```

### 5. Update Backend Configuration

```powershell
# API Server
cd backend/api-server
copy .env.supabase.example .env
notepad .env  # Fill in Supabase credentials

# Agents Service
cd backend/agents-service
copy .env.supabase.example .env
notepad .env  # Fill in Supabase credentials
```

### 6. Validate Migration

```powershell
cd backend
node validate-supabase-connection.js
```

**Expected output**: "✅ Supabase migration validation PASSED!"

### 7. Start Backend Services

```powershell
# API Server
cd backend/api-server
npm start

# Agents Service (in new terminal)
cd backend/agents-service
npm start
```

## File Structure

```
supabase-migration/
├── 01_create_schemas_and_core_tables.sql  # Core schema migration
├── 02_create_tracking_schema.sql          # Tracking schema migration
├── 03_data_export_guide.sql               # Export data from local
├── 04_data_import_guide.sql               # Import data to Supabase
├── MIGRATION_GUIDE.md                     # Detailed guide
└── README.md                              # This file

backend/
├── validate-supabase-connection.js        # Validation script
├── api-server/
│   └── .env.supabase.example             # API server config template
└── agents-service/
    └── .env.supabase.example             # Agents service config template
```

## Key Points

### ✅ What Stays the Same

- **Schema structure**: Identical to local PostgreSQL
- **Table names**: No changes
- **Column names**: No changes
- **Data types**: No changes
- **Foreign keys**: Same relationships
- **Indexes**: Same performance optimizations
- **Triggers**: Same business logic
- **API code**: Zero changes required
- **Agent code**: Zero changes required

### 🔄 What Changes

- **Database host**: From `localhost` to `db.xxxxx.supabase.co`
- **Database name**: From `logistics_core1` to `postgres`
- **Connection string**: Updated in `.env` files only

### 🚫 What's NOT Included

- **Supabase Auth**: Not used (we use custom auth)
- **Supabase Storage**: Not used
- **Supabase Realtime**: Not used (we use WebSockets)
- **Row Level Security (RLS)**: Not enabled (optional)
- **Supabase JS Client**: Not used (we use `pg` library)

## Supabase Credentials

Get these from **Supabase Dashboard → Project Settings → Database**:

```env
DB_HOST=db.xxxxxxxxxxxxx.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your-database-password
```

**Important**: Use **database password**, not project password!

## Connection String Format

```
postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres
```

Example:
```
postgresql://postgres:mypassword@db.abcdefg.supabase.co:5432/postgres
```

## Import Order (Critical!)

Due to foreign key constraints, import data in this order:

1. `core.msmes` (no dependencies)
2. `core.vehicles` (no dependencies)
3. `core.drivers` (depends on vehicles)
4. `warehouse.warehouses` (depends on msmes)
5. `core.users` (depends on msmes, drivers)
6. `core.shipments` (depends on warehouses, vehicles, drivers, msmes)
7. `core.shipment_items` (depends on shipments)
8. `audit.audit_log` (depends on users, msmes, drivers)

## Validation Checklist

After migration, verify:

- [ ] All schemas exist (core, warehouse, audit, tracking)
- [ ] All tables exist (8 core tables + 4 tracking tables)
- [ ] PostGIS extension installed
- [ ] Row counts match local database
- [ ] Foreign keys working
- [ ] Indexes created
- [ ] Triggers active
- [ ] API server connects successfully
- [ ] Agents service connects successfully
- [ ] Sample queries return correct data
- [ ] Authentication works
- [ ] Shipment creation works
- [ ] Dashboard loads data

## Troubleshooting

### Connection Issues

**Problem**: Can't connect to Supabase

**Solutions**:
- Check if project is paused (free tier auto-pauses)
- Verify host ends with `.supabase.co`
- Use port `5432` (not `6543`)
- Reset database password if needed

### Schema Issues

**Problem**: Tables not found

**Solutions**:
- Run migration scripts in correct order
- Check Supabase SQL Editor for errors
- Verify scripts completed successfully

### Data Import Issues

**Problem**: Foreign key violations

**Solutions**:
- Import data in correct order (see above)
- Verify parent records exist first
- Check for orphaned records in source

## Performance Tips

1. **Connection Pooling**: Adjust pool size in `.env`
   ```env
   DB_POOL_MIN=2
   DB_POOL_MAX=10
   ```

2. **Query Optimization**: All indexes are created automatically

3. **Monitoring**: Use Supabase Dashboard → Database → Query Performance

## Security

1. **Never commit `.env` files** with real credentials
2. **Use environment variables** in production
3. **Rotate passwords** regularly
4. **Enable SSL** (automatic in Supabase)
5. **Monitor access logs** in Supabase Dashboard

## Support

- **Detailed Guide**: See `MIGRATION_GUIDE.md`
- **Supabase Docs**: https://supabase.com/docs
- **Supabase Discord**: https://discord.supabase.com

## Next Steps

After successful migration:

1. Test all API endpoints
2. Verify agent event processing
3. Test authentication flow
4. Verify dashboard data
5. Test shipment creation
6. Monitor Supabase Dashboard
7. Set up automated backups (included in Supabase)
8. Share credentials with team

## Migration Complete! 🎉

Your application now runs on Supabase with zero code changes. The database layer has been replaced as a drop-in replacement while preserving all functionality.
