-- FINAL USER CREATION SCRIPT - Matches actual core.users table structure
-- Run in Supabase SQL Editor

-- Step 1: Make password_hash nullable (since we use Supabase Auth)
ALTER TABLE core.users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Step 2: Create users (replace USER_UID with actual UID from Supabase Auth)

-- DRIVER (no company needed)
INSERT INTO core.users (user_id, email, name, role, is_active, created_at, updated_at)
VALUES ('USER_UID_HERE', 'driver@test.com', 'Test Driver', 'Driver', true, NOW(), NOW());

-- For roles that need a company:

-- ADMIN
-- First create company:
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Admin Company', 'urban')
RETURNING msme_id;
-- Copy msme_id, then:
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active, created_at, updated_at)
VALUES ('USER_UID_HERE', 'admin@test.com', 'Test Admin', 'Admin', 'MSME_ID_HERE', true, NOW(), NOW());

-- SUPER ADMIN
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Platform Admin', 'urban')
RETURNING msme_id;
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active, created_at, updated_at)
VALUES ('USER_UID_HERE', 'superadmin@test.com', 'Super Admin', 'Super_Admin', 'MSME_ID_HERE', true, NOW(), NOW());

-- MSME SELLER
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Seller Company', 'urban')
RETURNING msme_id;
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active, created_at, updated_at)
VALUES ('USER_UID_HERE', 'seller@test.com', 'Test Seller', 'MSME_Seller', 'MSME_ID_HERE', true, NOW(), NOW());

-- MSME BUYER
INSERT INTO core.msmes (msme_id, name, city_type)
VALUES (gen_random_uuid(), 'Buyer Company', 'urban')
RETURNING msme_id;
INSERT INTO core.users (user_id, email, name, role, msme_id, is_active, created_at, updated_at)
VALUES ('USER_UID_HERE', 'buyer@test.com', 'Test Buyer', 'MSME_Buyer', 'MSME_ID_HERE', true, NOW(), NOW());

-- Step 3: Verify
SELECT 
  u.user_id,
  u.email,
  u.name,
  u.role,
  m.name as company_name
FROM core.users u
LEFT JOIN core.msmes m ON u.msme_id = m.msme_id
ORDER BY u.email;
