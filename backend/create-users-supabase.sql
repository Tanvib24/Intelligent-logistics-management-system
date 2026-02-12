-- Complete User Creation Script for Supabase Dashboard
-- Run these queries in Supabase SQL Editor

-- Step 1: Check table structures (run this first to see what columns exist)
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'users'
ORDER BY ordinal_position;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'core' AND table_name = 'msmes'
ORDER BY ordinal_position;

-- Step 2: Fix password_hash column (make it nullable since we use Supabase Auth)
ALTER TABLE core.users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Step 3: Create users (replace USER_UID with actual UID from Supabase Auth Users page)

-- DRIVER (no company needed)
INSERT INTO core.users (user_id, email, name, role, is_active)
VALUES ('USER_UID_HERE', 'driver@test.com', 'Test Driver', 'Driver', true);

-- For roles that need a company, first create the company:
-- ADMIN
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Admin Company', 'urban')
RETURNING msme_id;
-- Copy the msme_id, then:
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES ('USER_UID_HERE', 'admin@test.com', 'Test Admin', 'Admin', 'MSME_ID_HERE', true);

-- SUPER ADMIN
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Platform Admin', 'urban')
RETURNING msme_id;
-- Copy the msme_id, then:
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES ('USER_UID_HERE', 'superadmin@test.com', 'Super Admin', 'Super_Admin', 'MSME_ID_HERE', true);

-- MSME SELLER
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Seller Company', 'urban')
RETURNING msme_id;
-- Copy the msme_id, then:
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES ('USER_UID_HERE', 'seller@test.com', 'Test Seller', 'MSME_Seller', 'MSME_ID_HERE', true);

-- MSME BUYER
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Buyer Company', 'urban')
RETURNING msme_id;
-- Copy the msme_id, then:
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active)
VALUES ('USER_UID_HERE', 'buyer@test.com', 'Test Buyer', 'MSME_Buyer', 'MSME_ID_HERE', true);

-- Step 4: Verify users were created
SELECT 
  u.user_id,
  u.email,
  u.name,
  u.role,
  m.name as company_name
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
ORDER BY u.email;
