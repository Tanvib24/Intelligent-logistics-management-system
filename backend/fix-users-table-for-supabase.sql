-- Fix core.users table to work with Supabase Auth
-- The password is stored in auth.users (Supabase Auth), not in core.users

-- Option 1: Make password_hash nullable (recommended if you want to keep the column)
ALTER TABLE core.users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Option 2: Drop the password_hash column entirely (cleaner approach)
-- Uncomment the line below if you want to remove it completely
-- ALTER TABLE core.users DROP COLUMN IF EXISTS password_hash;

-- Verify the change
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'core' 
  AND table_name = 'users'
ORDER BY ordinal_position;
