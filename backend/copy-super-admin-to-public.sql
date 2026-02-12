-- Step 1: Check if Super Admin exists in core.users
SELECT 
    user_id,
    email,
    name,
    role,
    is_active
FROM core.users
WHERE email = 'superadmin@test.com';

-- Step 2: If Super Admin exists in core.users, copy to public.users
-- If NOT in core.users, create in both core and public
-- Run the appropriate section below based on Step 1 results

-- ============================================
-- OPTION A: If Super Admin EXISTS in core.users
-- ============================================
INSERT INTO public.users (user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at)
SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at
FROM core.users
WHERE email = 'superadmin@test.com'
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- ============================================
-- OPTION B: If Super Admin DOES NOT exist in core.users
-- ============================================
-- Create in both core and public using the auth.users ID
DO $$
BEGIN
    -- Insert into core.users
    INSERT INTO core.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (
        'd6d07001-9d20-4f80-ac0d-eea75a7a7680'::uuid,
        'superadmin@test.com',
        'Super Administrator',
        'Super_Admin',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    -- Insert into public.users
    INSERT INTO public.users (user_id, email, name, role, is_active, created_at, updated_at)
    VALUES (
        'd6d07001-9d20-4f80-ac0d-eea75a7a7680'::uuid,
        'superadmin@test.com',
        'Super Administrator',
        'Super_Admin',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
        role = 'Super_Admin',
        is_active = true,
        updated_at = NOW();

    RAISE NOTICE 'Super Admin created in both core and public schemas';
END $$;

-- Step 3: Verify Super Admin is now in public.users
SELECT 
    user_id,
    email,
    name,
    role,
    is_active
FROM public.users
WHERE email = 'superadmin@test.com';
