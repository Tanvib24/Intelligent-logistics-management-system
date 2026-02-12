-- Verify Super Admin exists in Supabase Auth
SELECT 
    id,
    email,
    created_at,
    email_confirmed_at
FROM auth.users
WHERE email = 'superadmin@test.com';

-- Check if Super Admin exists in public.users
SELECT 
    user_id,
    email,
    name,
    role,
    is_active
FROM public.users
WHERE email = 'superadmin@test.com';

-- If Super Admin is missing from public.users, copy from core.users
INSERT INTO public.users (user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at)
SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at
FROM core.users
WHERE email = 'superadmin@test.com'
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = EXCLUDED.updated_at;

-- Verify Super Admin is now in public.users
SELECT 
    user_id,
    email,
    name,
    role,
    is_active
FROM public.users
WHERE email = 'superadmin@test.com';
