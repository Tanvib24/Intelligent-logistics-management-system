-- Insert User Profiles for Existing Auth Users
-- Run this in Supabase SQL Editor

-- First, let's see what auth users exist
-- SELECT id, email, raw_user_meta_data FROM auth.users;

-- Insert profiles for test users
-- Replace the user_id values with the actual IDs from auth.users table

-- You need to:
-- 1. Go to Supabase Dashboard > SQL Editor
-- 2. Run: SELECT id, email FROM auth.users WHERE email IN ('admin@logistics.com', 'seller@logistics.com', 'buyer@logistics.com', 'driver@logistics.com');
-- 3. Copy the IDs and replace them below
-- 4. Run this script

-- Example (replace 'USER_ID_HERE' with actual UUIDs from step 2):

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

-- Verify the insert
SELECT u.user_id, u.email, u.name, u.role, u.is_active 
FROM public.users u
WHERE u.email IN ('admin@logistics.com', 'seller@logistics.com', 'buyer@logistics.com', 'driver@logistics.com');
