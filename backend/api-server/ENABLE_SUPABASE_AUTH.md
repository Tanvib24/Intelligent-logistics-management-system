# Enable Supabase Auth - Quick Guide

## The Issue

You're seeing: `"Email address is invalid"` or `"User not allowed"`

This means Supabase Auth needs to be configured.

## Solution (2 minutes)

### Step 1: Go to Supabase Dashboard

Open: https://supabase.com/dashboard/project/hrawioxahfinjocdyelg/auth/providers

### Step 2: Enable Email Provider

1. Find **"Email"** in the list of providers
2. Click the toggle to **turn it ON** (it should turn green/blue)
3. **IMPORTANT:** Scroll down and find **"Confirm email"**
4. **DISABLE** "Confirm email" (toggle it OFF) - this allows immediate login without email verification
5. Click **"Save"** at the bottom

### Step 3: Test Registration

Now run this command:

```bash
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test@12345",
    "name": "Test User",
    "role": "msme_seller"
  }'
```

You should see a success response with an access_token!

### Step 4: Test Login

```bash
curl -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test@12345"
  }'
```

## What This Does

- **Enables Email Auth**: Allows users to register with email/password
- **Disables Email Confirmation**: Users can login immediately without verifying email (good for testing)
- **Allows Signups**: Permits new user registration

## After Enabling

You can:
✅ Register new users via API
✅ Login with email/password
✅ Use role-specific login endpoints
✅ Access protected routes with tokens

## Troubleshooting

**If you still see errors:**

1. **Check if Email provider is ON** (green/blue toggle)
2. **Check if "Confirm email" is OFF** (disabled)
3. **Wait 10 seconds** after saving (Supabase needs to restart)
4. **Try the curl command again**

**If registration works but login fails:**
- The user was created successfully
- Try logging in with the same credentials

**If you see "Email rate limit exceeded":**
- Supabase limits signups to prevent spam
- Wait a few minutes or use a different email

## Quick Test Script

After enabling, run:
```bash
cd backend/api-server
node test-auth.js
```

This will test registration, login, and role enforcement automatically!
