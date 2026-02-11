# Supabase API Setup

## Enable Custom Schemas in Supabase

To use the custom schemas (core, warehouse, audit, tracking) via Supabase REST API, you need to expose them in PostgREST.

### Steps:

1. Go to your Supabase Dashboard: https://supabase.com/dashboard/project/hrawioxahfinjocdyelg

2. Navigate to **Settings** → **API** → **API Settings**

3. Find the **Exposed schemas** section

4. Add these schemas (comma-separated):
   ```
   public, core, warehouse, audit, tracking
   ```

5. Click **Save**

6. Wait a few seconds for the API to restart

### Verify Setup

Run this test:
```bash
node test-supabase-connection.js
```

If schemas are exposed correctly, you should see tables accessible.

### Alternative: Use RPC Functions

If you can't expose schemas directly, we can create RPC (Remote Procedure Call) functions in Supabase to access the data.

This is already set up in the migration scripts.
