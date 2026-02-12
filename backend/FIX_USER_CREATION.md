# Fix User Creation - Connection Issue Resolved

## Problem
The original script (`create-user-with-supabase-auth.js`) was failing with "Tenant or user not found" error because the connection pooler (port 6543) is not accessible from your local machine.

## Solution
Use the direct connection script that connects to port 5432 instead.

## Steps

### 1. Test Database Connection
First, verify which connection method works:

```powershell
cd msme-smart-logistics/backend
node test-db-connection.js
```

This will test both pooler (6543) and direct (5432) connections.

### 2. Create Users with Direct Connection

Use the new script `create-user-direct.js`:

**Single User:**
```powershell
node create-user-direct.js driver@test.com Pass@123 "Test Driver" Driver
```

**MSME Seller with Company:**
```powershell
node create-user-direct.js seller@abc.com Pass@123 "ABC Seller" MSME_Seller "ABC Manufacturing"
```

**Batch Mode (creates 4 test users):**
```powershell
node create-user-direct.js --batch
```

### 3. Available Roles
- `Driver` - Delivery driver (no company required)
- `Admin` - Company admin (requires company name)
- `Super_Admin` - System admin (requires company name)
- `MSME_Seller` - Seller user (requires company name)
- `MSME_Buyer` - Buyer user (requires company name)

## What Changed?

### Old Script (create-user-with-supabase-auth.js)
```javascript
const pool = new Pool({
  host: process.env.DATABASE_HOST,  // aws-0-ap-south-1.pooler.supabase.com
  port: 6543,  // Connection pooler - NOT accessible locally
  // ...
});
```

### New Script (create-user-direct.js)
```javascript
const pool = new Pool({
  host: process.env.DATABASE_HOST.replace('.pooler', ''),  // aws-0-ap-south-1.supabase.com
  port: 5432,  // Direct connection - works locally
  ssl: { rejectUnauthorized: false },  // Required for direct connection
  // ...
});
```

## Quick Test

Create a test driver:
```powershell
cd msme-smart-logistics/backend
node create-user-direct.js driver@test.com Pass@123 "Test Driver" Driver
```

Expected output:
```
📝 Creating user: Test Driver (driver@test.com)
────────────────────────────────────────────────────────────
1️⃣  Creating Supabase Auth user...
   ✅ Supabase Auth user created: [uuid]
3️⃣  Creating user profile in core.users...
   ✅ User profile created in core.users

════════════════════════════════════════════════════════════
✅ USER CREATED SUCCESSFULLY
════════════════════════════════════════════════════════════
Name:     Test Driver
Email:    driver@test.com
Password: Pass@123
Role:     Driver
Auth ID:  [uuid]
════════════════════════════════════════════════════════════

✨ User can now login with these credentials!
```

## Notes
- The direct connection (port 5432) works from your local machine
- The connection pooler (port 6543) is for production/server use
- Both scripts create users in Supabase Auth + core.users table
- If user creation fails, the script automatically rolls back and deletes the auth user
