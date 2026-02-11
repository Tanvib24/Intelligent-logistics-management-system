# Supabase Quick Start Guide

## Your Supabase Project Details

**Project URL**: https://hrawioxahfinjocdyelg.supabase.co
**Project Reference**: hrawioxahfinjocdyelg

## Step 1: Get Database Password

1. Go to: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/settings/database
2. Scroll to **Database Password** section
3. Click **Reset Database Password** if you don't have it
4. Copy the password (you'll need it in Step 3)

## Step 2: Run Migration Scripts

### 2.1 Open Supabase SQL Editor

Go to: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/sql/new

### 2.2 Run First Migration Script

1. Open file: `01_create_schemas_and_core_tables.sql`
2. Copy ALL contents
3. Paste into Supabase SQL Editor
4. Click **Run** (or press Ctrl+Enter)
5. Wait for completion (~10 seconds)
6. Verify you see: "Core schema and tables created successfully!"

### 2.3 Run Second Migration Script

1. Open file: `02_create_tracking_schema.sql`
2. Copy ALL contents
3. Paste into Supabase SQL Editor
4. Click **Run**
5. Wait for completion (~5 seconds)
6. Verify you see: "Tracking schema created successfully!"

## Step 3: Update Backend Configuration

### 3.1 API Server Configuration

```powershell
cd msme-smart-logistics/backend/api-server
```

Create/update `.env` file with these values:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Supabase Database Connection
DB_HOST=db.hrawioxahfinjocdyelg.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=YOUR_DATABASE_PASSWORD_HERE

# Database Pool Configuration
DB_POOL_MIN=2
DB_POOL_MAX=10

# JWT Configuration
JWT_SECRET=your_jwt_secret_change_in_production_min_32_chars
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_ROUNDS=10

# CORS Configuration
CORS_ORIGIN=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Redis Configuration
REDIS_URL=redis://localhost:6379

# Event Bus Configuration
EVENT_BUS_TYPE=memory
```

**Replace `YOUR_DATABASE_PASSWORD_HERE` with your actual database password from Step 1!**

### 3.2 Agents Service Configuration

```powershell
cd msme-smart-logistics/backend/agents-service
```

Create/update `.env` file with these values:

```env
# Supabase Database Connection
DB_HOST=db.hrawioxahfinjocdyelg.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=YOUR_DATABASE_PASSWORD_HERE

# Database Pool Configuration
DB_POOL_MIN=2
DB_POOL_MAX=10

# Event Bus Configuration
EVENT_BUS_TYPE=memory
```

**Replace `YOUR_DATABASE_PASSWORD_HERE` with the same password!**

## Step 4: Validate Connection

```powershell
cd msme-smart-logistics/backend
node validate-supabase-connection.js
```

**Expected output**: "✅ Supabase migration validation PASSED!"

If you see errors, check:
- Database password is correct
- Migration scripts ran successfully
- No typos in `.env` files

## Step 5: Start Backend Services

### 5.1 Start API Server

```powershell
cd msme-smart-logistics/backend/api-server
npm start
```

**Expected output**:
```
Database connection established
Database connection test successful
Server running on port 3000
```

### 5.2 Start Agents Service (in new terminal)

```powershell
cd msme-smart-logistics/backend/agents-service
npm start
```

**Expected output**:
```
Database connection established
Agents service started
```

## Step 6: Test API

Open browser or use curl:

```powershell
# Test health endpoint
curl http://localhost:3000/health

# Test database connection
curl http://localhost:3000/api/msmes
```

## Connection String Format

If you prefer using a connection string instead of individual fields:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.hrawioxahfinjocdyelg.supabase.co:5432/postgres
```

## Supabase Dashboard Links

- **SQL Editor**: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/sql
- **Table Editor**: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/editor
- **Database Settings**: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/settings/database
- **Logs**: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/logs/postgres-logs

## Data Import (Optional)

If you have existing data to import:

1. Export from local PostgreSQL (see `03_data_export_guide.sql`)
2. Import to Supabase (see `04_data_import_guide.sql`)

Or start fresh with empty tables!

## Troubleshooting

### Can't Connect

**Error**: `ECONNREFUSED` or `Connection refused`

**Solution**:
- Check if Supabase project is paused (free tier auto-pauses)
- Go to: https://hrawioxahfinjocdyelg.supabase.co
- Click "Resume" if project is paused

### Authentication Failed

**Error**: `password authentication failed`

**Solution**:
- Reset database password in Supabase Dashboard
- Update `.env` files with new password
- Restart backend services

### Schema Not Found

**Error**: `schema "core" does not exist`

**Solution**:
- Run migration scripts again
- Check Supabase SQL Editor for errors
- Verify scripts completed successfully

## Next Steps

1. ✅ Migration scripts run
2. ✅ Backend connected to Supabase
3. ✅ APIs working
4. 🔄 Import existing data (optional)
5. 🔄 Test all features
6. 🔄 Deploy to production

## Support

- **Migration Guide**: See `MIGRATION_GUIDE.md` for detailed instructions
- **Supabase Docs**: https://supabase.com/docs
- **Supabase Support**: https://supabase.com/dashboard/support

## Summary

Your Supabase database is ready! Just:
1. Get database password
2. Run 2 migration scripts
3. Update 2 `.env` files
4. Start backend services

**No code changes needed!** 🎉
