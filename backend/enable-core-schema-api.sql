-- Enable core schema for Supabase API access
-- Run this in Supabase SQL Editor

-- Grant usage on core schema to anon and authenticated roles
GRANT USAGE ON SCHEMA core TO anon, authenticated;

-- Grant select, insert, update, delete on all tables in core schema
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core TO anon, authenticated;

-- Grant usage on all sequences in core schema
GRANT USAGE ON ALL SEQUENCES IN SCHEMA core TO anon, authenticated;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA core GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA core GRANT USAGE ON SEQUENCES TO anon, authenticated;

-- Verify grants
SELECT 
    schemaname,
    tablename,
    array_agg(DISTINCT privilege_type) as privileges
FROM information_schema.table_privileges
WHERE grantee IN ('anon', 'authenticated')
AND schemaname = 'core'
GROUP BY schemaname, tablename
ORDER BY tablename;
