# Quick Start Guide

Get the MSME Logistics API server running in 5 minutes.

## Step 1: Install Dependencies

```bash
cd msme-smart-logistics/backend/api-server
npm install
```

## Step 2: Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set your database credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=logistics_core
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your_secret_key_change_this
```

## Step 3: Verify Database

Ensure PostgreSQL is running and the `logistics_core` database exists with migrations applied.

```bash
# Connect to PostgreSQL
psql -U postgres -d logistics_core

# Verify tables exist
\dt core.*
\dt audit.*
\dt warehouse.*
```

## Step 4: Start Server

```bash
npm run dev
```

You should see:
```
Database connection test successful
Server running on port 3000
Environment: development
```

## Step 5: Test API

### Health Check
```bash
curl http://localhost:3000/health
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@logistics.com",
    "password": "password123"
  }'
```

You'll receive a JWT token in the response. Use this token for authenticated requests:

### Get Current User
```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Test Credentials

All sample users have password: `password123`

- **Admin**: `admin@logistics.com`
- **Seller**: `seller1@msme.com`
- **Buyer**: `buyer1@msme.com`
- **Driver**: `driver1@logistics.com`

## Next Steps

- Implement Shipments API
- Implement Drivers API
- Implement Vehicles API
- Implement Warehouses API
- Add event bus integration
- Deploy agents

## Troubleshooting

**Port already in use?**
```bash
# Change PORT in .env
PORT=3001
```

**Database connection fails?**
- Check PostgreSQL is running: `pg_isready`
- Verify credentials in `.env`
- Check database exists: `psql -U postgres -l | grep logistics_core`

**JWT errors?**
- Ensure JWT_SECRET is set in `.env`
- Use a strong random string (not the default)
