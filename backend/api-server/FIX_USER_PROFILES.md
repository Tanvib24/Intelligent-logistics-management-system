# Fix User Profiles Issue

## Problem
Users exist in Supabase Auth but their profiles are missing from the `public.users` table, causing "User profile not found" errors during login.

## Solution
Run the SQL script to create the missing user profiles.

## Steps

### 1. Open Supabase Dashboard
Go to: https://hrawioxahfinjocdyelg.supabase.co

### 2. Navigate to SQL Editor
- Click on "SQL Editor" in the left sidebar
- Click "New query"

### 3. Run the Profile Creation Script
Copy and paste this SQL:

```sql
-- Insert profiles for existing auth users
INSERT INTO public.users (user_id, email, name, role, is_active, created_at, updated_at)
SELECT 
  au.id as user_id,
  au.email,
  CASE 
    WHEN au.email = 'admin@logistics.com' THEN 'Admin User'
    WHEN au.email = 'seller@logistics.com' THEN 'MSME Seller'
    WHEN au.email = 'buyer@logistics.com' THEN 'MSME Buyer'
    WHEN au.email = 'driver@logistics.com' THEN 'Driver User'
  END as name,
  CASE 
    WHEN au.email = 'admin@logistics.com' THEN 'admin'
    WHEN au.email = 'seller@logistics.com' THEN 'msme_seller'
    WHEN au.email = 'buyer@logistics.com' THEN 'msme_buyer'
    WHEN au.email = 'driver@logistics.com' THEN 'driver'
  END as role,
  true as is_active,
  NOW() as created_at,
  NOW() as updated_at
FROM auth.users au
WHERE au.email IN ('admin@logistics.com', 'seller@logistics.com', 'buyer@logistics.com', 'driver@logistics.com')
  AND NOT EXISTS (
    SELECT 1 FROM public.users pu WHERE pu.user_id = au.id
  );
```

### 4. Verify the Profiles Were Created
Run this query to check:

```sql
SELECT u.user_id, u.email, u.name, u.role, u.is_active 
FROM public.users u
WHERE u.email IN ('admin@logistics.com', 'seller@logistics.com', 'buyer@logistics.com', 'driver@logistics.com');
```

You should see 4 rows with all the test users.

### 5. Test Login
After running the SQL, test the login:

```bash
node quick-test.js
```

## Your Test Credentials

| Role   | Email                   | Password   | Login Endpoint           |
|--------|-------------------------|------------|--------------------------|
| Admin  | admin@logistics.com     | Admin@123  | /api/auth/login/admin    |
| Seller | seller@logistics.com    | Seller@123 | /api/auth/login/seller   |
| Buyer  | buyer@logistics.com     | Buyer@123  | /api/auth/login/buyer    |
| Driver | driver@logistics.com    | Driver@123 | /api/auth/login/driver   |

## Why This Happened
When users were initially created in Supabase Auth, the profile creation step in the `public.users` table failed (likely due to RLS policies or permissions). The SQL script above creates the missing profiles by joining the auth.users table with the public.users table.

## Prevention
Going forward, the registration endpoint should properly create both:
1. Auth user (in `auth.users`)
2. User profile (in `public.users`)

The current code already handles this correctly, so new registrations should work fine.
