# Manual Database Setup Guide

Since the automated script requires your PostgreSQL password, please follow these manual steps:

## Step 1: Find Your PostgreSQL Password

Your PostgreSQL password was set during installation. If you don't remember it:

**Option A: Reset Password**
1. Open pgAdmin 4 (installed with PostgreSQL)
2. Right-click on "PostgreSQL 18" server
3. Select "Properties" → "Connection"
4. Or reset password using command line

**Option B: Use pgAdmin**
1. Open pgAdmin 4
2. Connect to your PostgreSQL server
3. Use pgAdmin's SQL tool to run commands

## Step 2: Create Database (Using pgAdmin)

1. Open pgAdmin 4
2. Connect to PostgreSQL 18 server
3. Right-click "Databases" → "Create" → "Database"
4. Name: `msme_logistics`
5. Click "Save"

## Step 3: Run Schema (Using pgAdmin)

1. In pgAdmin, select the `msme_logistics` database
2. Click "Tools" → "Query Tool"
3. Open file: `backend/schema/logistics_core1.sql`
4. Click "Execute" (F5)
5. Verify tables were created (should see: users, msmes, warehouses, shipments, etc.)

## Step 4: Create .env Files

### For `agents-service/.env`:

Create file: `backend/agents-service/.env`

```env
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=YOUR_PASSWORD_HERE
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Event Bus Configuration
EVENT_BUS_TYPE=memory

# Monitoring Agent Configuration
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_ROAD_DISTANCE_FACTOR=1.3
MONITORING_LOADING_TIME_MINUTES=30
MONITORING_BUFFER_TIME_MINUTES=15
MONITORING_DELAY_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_DELAY_MINUTES=120
MONITORING_AT_RISK_SPEED_THRESHOLD=60
MONITORING_DELAYED_SPEED_THRESHOLD=80
MONITORING_WARNING_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_THRESHOLD_MINUTES=60
MONITORING_LOCATION_ACCURACY_THRESHOLD_METERS=1000

# Exception Resolution Agent Configuration
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60
EXCEPTION_STANDARD_TIMEOUT_MINUTES=120
EXCEPTION_ESCALATION_TIMEOUT_HOURS=4
EXCEPTION_AUTO_ESCALATE_CRITICAL=true
EXCEPTION_ESCALATION_WARNING_THRESHOLD=0.75
EXCEPTION_SEARCH_RADIUS_KM=50
EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180
EXCEPTION_MODERATE_DELAY_THRESHOLD_MINUTES=60
EXCEPTION_MAX_RETRY_ATTEMPTS=3

# Audit Agent Configuration
AUDIT_RETENTION_DAYS=2555
AUDIT_COMPRESSION_ENABLED=true
AUDIT_COMPRESSION_AGE_DAYS=90
AUDIT_COMPRESSION_ALGORITHM=gzip
AUDIT_BATCH_SIZE=1000
AUDIT_WRITE_TIMEOUT_MS=100
AUDIT_MAX_RETRY_ATTEMPTS=5
AUDIT_ALERT_ON_WRITE_FAILURE=true
AUDIT_ALERT_ON_DISK_SPACE_THRESHOLD=90
```

### For `api-server/.env`:

Create file: `backend/api-server/.env`

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=YOUR_PASSWORD_HERE

# JWT Configuration
JWT_SECRET=msme_logistics_jwt_secret_change_in_production_min_32_chars_long
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_ROUNDS=10

# CORS Configuration
CORS_ORIGIN=http://localhost:3001

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Event Bus Configuration
EVENT_BUS_TYPE=memory
```

**IMPORTANT:** Replace `YOUR_PASSWORD_HERE` with your actual PostgreSQL password in both files!

## Step 5: Test Database Connection

Open PowerShell in the `backend` directory and run:

```powershell
# Test with Node.js
node -e "const {Pool}=require('pg');const pool=new Pool({host:'localhost',port:5432,database:'msme_logistics',user:'postgres',password:'YOUR_PASSWORD'});pool.query('SELECT NOW()',(_,r)=>{console.log('Connected:',r.rows[0]);pool.end()});"
```

Replace `YOUR_PASSWORD` with your actual password.

## Step 6: Start Services

### Terminal 1 - API Server:
```powershell
cd api-server
npm run dev
```

You should see:
```
🚀 API Server running on port 3000
✅ Database connected successfully
```

### Terminal 2 - Agents Service:
```powershell
cd agents-service
npm run dev
```

You should see:
```
=== All agents initialized successfully ===
- MonitoringAgent: Tracking shipment progress and ETAs
- ExceptionResolutionAgent: Handling delivery exceptions
- AuditAgent: Recording all system events
```

## Step 7: Test the System

### Terminal 3 - Run Tests:
```powershell
cd backend
node test-backend-system.js
```

## Troubleshooting

### "password authentication failed"
- Double-check your password in the .env files
- Try connecting with pgAdmin first to verify password
- Password is case-sensitive

### "database does not exist"
- Make sure you created the `msme_logistics` database in Step 2
- Check database name spelling

### "relation does not exist"
- Schema wasn't applied correctly
- Re-run the schema SQL file in pgAdmin

### "port 3000 already in use"
- Change PORT in api-server/.env to 3001 or another port
- Or stop the process using port 3000

## Quick Test (Without Starting Servers)

Test agents only (no database required):
```powershell
cd agents-service
node test-event-flow.js
```

This will test the event flow without needing database connection.

## Summary Checklist

- [ ] PostgreSQL 18 is running
- [ ] Database `msme_logistics` created
- [ ] Schema `logistics_core1.sql` applied
- [ ] Tables created (users, msmes, warehouses, shipments, etc.)
- [ ] `.env` file created in `agents-service/`
- [ ] `.env` file created in `api-server/`
- [ ] Password updated in both `.env` files
- [ ] API server starts without errors
- [ ] Agents service starts without errors
- [ ] Test script runs successfully

Once all checkboxes are complete, your system is fully operational!
