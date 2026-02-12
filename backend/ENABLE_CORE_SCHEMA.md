# Enable Core Schema for Supabase API

## Problem
Supabase API can only access tables in the `public` schema by default. Your app uses `core` schema, so you need to grant API access.

## Solution

Run this SQL in Supabase Dashboard → SQL Editor:

```sql
-- Grant usage on core schema to anon and authenticated roles
GRANT USAGE ON SCHEMA core TO anon, authenticated;

-- Grant select, insert, update, delete on all tables in core schema
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core TO anon, authenticated;

-- Grant usage on all sequences in core schema
GRANT USAGE ON ALL SEQUENCES IN SCHEMA core TO anon, authenticated;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA core GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA core GRANT USAGE ON SEQUENCES TO anon, authenticated;
```

Or run the script:
```powershell
# Copy the SQL from enable-core-schema-api.sql and paste in Supabase SQL Editor
```

## Test

After running the SQL, test login again:

```powershell
node test-driver-login.js
```

You should see:
```
✅ Auth successful!
✅ Profile found!
✅ Login successful!
```
