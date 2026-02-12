-- Quick Fix: Create users table in public schema and copy driver user
-- Run in Supabase SQL Editor

-- Create users table in public schema (matching core.users structure)
CREATE TABLE IF NOT EXISTS public.users (
    user_id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    msme_id UUID,
    driver_id UUID,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login_at TIMESTAMP
);

-- Copy all users from core.users to public.users
INSERT INTO public.users (user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at)
SELECT user_id, email, password_hash, name, role, msme_id, driver_id, is_active, created_at, updated_at, last_login_at
FROM core.users
ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    msme_id = EXCLUDED.msme_id,
    driver_id = EXCLUDED.driver_id,
    is_active = EXCLUDED.is_active,
    updated_at = EXCLUDED.updated_at,
    last_login_at = EXCLUDED.last_login_at;

-- Verify
SELECT user_id, email, name, role FROM public.users ORDER BY email;
