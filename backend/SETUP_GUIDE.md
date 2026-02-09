# MSME Smart Logistics Backend - Complete Setup Guide

This guide will help you set up and configure the complete backend system including the API server, agents service, and database.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- Git installed
- Terminal/Command Prompt access

## Step 1: Database Setup

### 1.1 Install PostgreSQL

**Windows**:
- Download from https://www.postgresql.org/download/windows/
- Run installer and follow prompts
- Remember the password you set for the `postgres` user

**Mac**:
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux**:
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### 1.2 Create Database

Open PostgreSQL command line (psql):

```bash
# Windows: Use "SQL Shell (psql)" from Start Menu
# Mac/Linux:
psql -U postgres
```

Create the database:

```sql
CREATE DATABASE msme_logistics;
\c msme_logistics
```

### 1.3 Run Database Schema

Navigate to the schema directory and run the SQL file:

```bash
cd msme-smart-logistics/backend/schema
psql -U postgres -d msme_logistics -f logistics_core1.sql
```

Verify tables were created:

```sql
\dt
```

You should see tables like: users, msmes, warehouses, drivers, vehicles, shipments, etc.

## Step 2: API Server Configuration

### 2.1 Install Dependencies

```bash
cd msme-smart-logistics/backend/api-server
npm install
```

### 2.2 Configure Environment

Copy the example environment file:

```bash
# Windows
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

Edit `.env` file with your settings:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=your_actual_password

# JWT Configuration (generate a secure secret)
JWT_SECRET=your_secure_jwt_secret_min_32_characters_long
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d

# Event Bus Configuration
EVENT_BUS_TYPE=memory
```

### 2.3 Build and Test

```bash
# Build TypeScript
npm run build

# Test the build
node dist/index.js
```

You should see:
```
🚀 API Server running on port 3000
✅ Database connected successfully
```

Press `Ctrl+C` to stop.

## Step 3: Agents Service Configuration

### 3.1 Install Dependencies

```bash
cd msme-smart-logistics/backend/agents-service
npm install
```

### 3.2 Configure Environment

Copy the example environment file:

```bash
# Windows
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

Edit `.env` file with your settings:

```env
# Database Configuration (same as API server)
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=your_actual_password

# Event Bus Configuration
EVENT_BUS_TYPE=memory

# Agent Configuration (defaults are fine for development)
MONITORING_AVERAGE_SPEED_KMH=40
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
AUDIT_RETENTION_DAYS=2555
```

### 3.3 Build and Test

```bash
# Build TypeScript
npm run build

# Test the agents
node test-agents.js
```

You should see all three agents initialize successfully.

## Step 4: Running the Complete System

### 4.1 Start API Server

Open a terminal:

```bash
cd msme-smart-logistics/backend/api-server
npm run dev
```

Keep this terminal open. The API server will run on http://localhost:3000

### 4.2 Start Agents Service

Open another terminal:

```bash
cd msme-smart-logistics/backend/agents-service
npm run dev
```

Keep this terminal open. The agents will start monitoring events.

### 4.3 Verify System is Running

Open a third terminal and test the API:

```bash
# Test health endpoint
curl http://localhost:3000/health

# Should return: {"status":"ok","timestamp":"..."}
```

## Step 5: Create Test Data

### 5.1 Register a User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePass123!",
    "name": "Admin User",
    "role": "Super_Admin"
  }'
```

### 5.2 Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePass123!"
  }'
```

Save the `accessToken` from the response.

### 5.3 Create an MSME

```bash
curl -X POST http://localhost:3000/api/msmes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "name": "Test MSME",
    "type": "manufacturer",
    "address": {
      "street": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001",
      "country": "India"
    },
    "contactPerson": "John Doe",
    "contactPhone": "+91-9876543210",
    "contactEmail": "contact@testmsme.com"
  }'
```

## Step 6: Production Deployment

### 6.1 Use Production Database

Update `.env` files with production database credentials:

```env
DATABASE_HOST=your-production-db-host
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics_prod
DATABASE_USER=msme_app_user
DATABASE_PASSWORD=strong_production_password
```

### 6.2 Use Redis for Event Bus

Install Redis:

```bash
# Windows: Download from https://redis.io/download
# Mac:
brew install redis
brew services start redis

# Linux:
sudo apt install redis-server
sudo systemctl start redis
```

Update `.env` files:

```env
EVENT_BUS_TYPE=redis
REDIS_URL=redis://localhost:6379
```

### 6.3 Build for Production

```bash
# API Server
cd msme-smart-logistics/backend/api-server
npm run build
NODE_ENV=production npm start

# Agents Service
cd msme-smart-logistics/backend/agents-service
npm run build
NODE_ENV=production npm start
```

### 6.4 Use Process Manager

Install PM2:

```bash
npm install -g pm2
```

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'api-server',
      cwd: './api-server',
      script: 'dist/index.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    },
    {
      name: 'agents-service',
      cwd: './agents-service',
      script: 'dist/index.js',
      instances: 1,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
```

Start with PM2:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Troubleshooting

### Database Connection Issues

**Error**: "Connection refused"
- Check PostgreSQL is running: `pg_isready`
- Verify credentials in `.env` file
- Check firewall settings

**Error**: "Database does not exist"
- Create database: `createdb -U postgres msme_logistics`
- Run schema: `psql -U postgres -d msme_logistics -f schema/logistics_core1.sql`

### Port Already in Use

**Error**: "Port 3000 is already in use"
- Change PORT in `.env` file
- Or kill the process using the port:
  ```bash
  # Windows
  netstat -ano | findstr :3000
  taskkill /PID <PID> /F
  
  # Mac/Linux
  lsof -ti:3000 | xargs kill -9
  ```

### TypeScript Build Errors

**Error**: "Cannot find module"
- Delete `node_modules` and reinstall:
  ```bash
  rm -rf node_modules package-lock.json
  npm install
  ```

### Agents Not Receiving Events

- Verify both services use the same EVENT_BUS_TYPE
- Check Redis is running if using Redis
- Verify network connectivity between services

## Monitoring

### Check API Server Logs

```bash
# Development
tail -f api-server/logs/app.log

# Production with PM2
pm2 logs api-server
```

### Check Agents Service Logs

```bash
# Development
tail -f agents-service/logs/app.log

# Production with PM2
pm2 logs agents-service
```

### Database Monitoring

```sql
-- Check active connections
SELECT * FROM pg_stat_activity WHERE datname = 'msme_logistics';

-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Next Steps

1. **Set up monitoring**: Install Prometheus + Grafana for metrics
2. **Configure logging**: Set up centralized logging with ELK stack
3. **Add SSL/TLS**: Configure HTTPS for production
4. **Set up backups**: Configure automated database backups
5. **Load testing**: Test system under load with tools like Apache JMeter
6. **CI/CD**: Set up automated deployment pipeline

## Support

For issues or questions:
- Check the README files in each service directory
- Review the API documentation in `backend/api/`
- Check agent specifications in `backend/agents/`
- Review database schema in `backend/schema/`

## Security Checklist

Before going to production:

- [ ] Change all default passwords
- [ ] Generate strong JWT secret (min 32 characters)
- [ ] Enable HTTPS/SSL
- [ ] Configure firewall rules
- [ ] Set up database user with limited permissions
- [ ] Enable database encryption at rest
- [ ] Configure rate limiting
- [ ] Set up intrusion detection
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Backup and disaster recovery plan

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Applications                      │
│                  (Web, Mobile, Desktop)                      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         v
┌─────────────────────────────────────────────────────────────┐
│                      API Server (Port 3000)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Auth    │  │Shipments │  │Warehouses│  │ Drivers  │   │
│  │Controller│  │Controller│  │Controller│  │Controller│   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         v
┌─────────────────────────────────────────────────────────────┐
│                    Event Bus (Redis/Memory)                  │
└────────────────────────┬────────────────────────────────────┘
                         │
                         v
┌─────────────────────────────────────────────────────────────┐
│                      Agents Service                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Monitoring  │  │  Exception   │  │    Audit     │     │
│  │    Agent     │  │  Resolution  │  │    Agent     │     │
│  │              │  │    Agent     │  │              │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         v
┌─────────────────────────────────────────────────────────────┐
│              PostgreSQL Database (Port 5432)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Users   │  │Shipments │  │Warehouses│  │ Drivers  │   │
│  │  MSMEs   │  │ Vehicles │  │  Stock   │  │ Audit    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Summary

You now have a complete, working MSME Smart Logistics backend system with:
- ✅ RESTful API server with authentication and authorization
- ✅ Three autonomous agents (Monitoring, Exception Resolution, Audit)
- ✅ Event-driven architecture with event bus
- ✅ PostgreSQL database with complete schema
- ✅ Development and production configurations
- ✅ Comprehensive documentation

The system is ready for development, testing, and deployment!
