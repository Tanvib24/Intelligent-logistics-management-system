# Final Setup Guide - Get Your App Running in 5 Minutes

## Current Status

✅ Backend running on port 3002
✅ Frontend running on port 5174
✅ Supabase connected
❌ Need to create users table and enable auth

## Setup Steps

### Step 1: Create Users Table (2 minutes)

1. **Go to Supabase SQL Editor:**
   https://supabase.com/dashboard/project/hrawioxahfinjocdyelg/sql/new

2. **Copy the entire contents of this file:**
   `backend/api-server/supabase-public-schema.sql`

3. **Paste into the SQL Editor**

4. **Click "RUN"** (bottom right)

5. **You should see:** "Users table created successfully in public schema!"

### Step 2: Enable Email Auth (1 minute)

1. **Go to Auth Providers:**
   https://supabase.com/dashboard/project/hrawioxahfinjocdyelg/auth/providers

2. **Find "Email" and toggle it ON**

3. **Scroll down and DISABLE "Confirm email"** (so users can login immediately without email verification)

4. **Click "Save"**

5. **Wait 10 seconds** for Supabase to restart

### Step 3: Test Registration (30 seconds)

Run this command:

```bash
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@logistics.com",
    "password": "Admin@123",
    "name": "Admin User",
    "role": "admin"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "email": "admin@logistics.com",
      "name": "Admin User",
      "role": "Admin"
    },
    "session": {
      "access_token": "eyJhbGc...",
      "refresh_token": "...",
      "expires_at": 1234567890
    }
  }
}
```

### Step 4: Test Login (30 seconds)

```bash
curl -X POST http://localhost:3002/api/auth/login/admin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@logistics.com",
    "password": "Admin@123"
  }'
```

**Expected Response:** Same as registration with access_token

### Step 5: Create More Users (Optional)

```bash
# Create Seller
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"seller@logistics.com","password":"Seller@123","name":"Test Seller","role":"msme_seller"}'

# Create Buyer
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"buyer@logistics.com","password":"Buyer@123","name":"Test Buyer","role":"msme_buyer"}'

# Create Driver
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"driver@logistics.com","password":"Driver@123","name":"Test Driver","role":"driver"}'
```

## Test Credentials

After creating users, you can login with:

| Role | Email | Password | Login Endpoint |
|------|-------|----------|----------------|
| Admin | admin@logistics.com | Admin@123 | `/api/auth/login/admin` |
| Seller | seller@logistics.com | Seller@123 | `/api/auth/login/seller` |
| Buyer | buyer@logistics.com | Buyer@123 | `/api/auth/login/buyer` |
| Driver | driver@logistics.com | Driver@123 | `/api/auth/login/driver` |

## Automated Test

Run this to test everything automatically:

```bash
cd backend/api-server
node test-auth.js
```

This will:
- Register a test user
- Login with general endpoint
- Login with role-specific endpoint
- Test role enforcement
- Get current user info

## Troubleshooting

### "column users.user_id does not exist"
- You haven't run the SQL script yet
- Go to Step 1 and run `supabase-public-schema.sql`

### "Email address is invalid" or "User not allowed"
- Email Auth is not enabled
- Go to Step 2 and enable Email provider

### "Invalid login credentials"
- User doesn't exist yet
- Register the user first (Step 3)

### "Access denied: This login is for [Role] only"
- This is correct! It means role enforcement is working
- Use the correct role-specific endpoint

## What's Next?

After setup is complete:

1. **Open Frontend:** http://localhost:5174/
2. **Register via UI** or use the test credentials above
3. **Login** with role-specific credentials
4. **Access role-specific dashboards**

## Architecture Summary

```
Frontend (React)
    ↓
Backend API (Express)
    ↓
Supabase (Database + Auth)
```

- **Authentication:** Supabase Auth (email/password)
- **Database:** Supabase PostgreSQL (via REST API)
- **Tables:** public.users (with RLS policies)
- **Tokens:** JWT tokens from Supabase Auth
- **Role Enforcement:** Backend validates role on login

## Success Indicators

✅ SQL script runs without errors
✅ Email provider is enabled (green toggle)
✅ Registration returns access_token
✅ Login returns access_token
✅ Role-specific login works
✅ Wrong role login is rejected

Your app is fully functional and secure!
