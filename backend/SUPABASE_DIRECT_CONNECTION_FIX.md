# Supabase Direct Connection Fix

## Problem
The connection pooler (port 6543) is not accessible from your local machine, causing "Tenant or user not found" errors.

## Solution
Updated `.env` to use direct Supabase connection (port 5432) instead of the pooler.

## Changes Made

### 1. Updated `.env` file
Changed from pooler to direct connection:

**Before:**
```
DATABASE_HOST=aws-0-ap-south-1.pooler.supabase.com
DATABASE_PORT=6543
```

**After:**
```
DATABASE_HOST=aws-0-ap-south-1.supabase.com
DATABASE_PORT=5432
```

### 2. Rebuild and Restart

```powershell
cd msme-smart-logistics/backend/api-server
npm run build
npm start
```

## What's Different?

- **Pooler (6543)**: Transaction mode, optimized for serverless, not accessible locally
- **Direct (5432)**: Session mode, works from local machine, perfect for development

## Next Steps

1. Rebuild the API server:
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm run build
   ```

2. Start the server:
   ```powershell
   npm start
   ```

3. Create users:
   ```powershell
   cd ../
   node create-user-direct.js driver@test.com Pass@123 "Test Driver" Driver
   ```

## Note
The `database.ts` config already has SSL configured for Supabase connections, so no code changes needed.
