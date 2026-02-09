# Duplicate Key Warning Fix

## Problem

You're seeing this React warning in the browser console:

```
Encountered two children with the same key, `098326c4-3fd4-4652-84b1-5ab2aff8fc4c`. 
Keys should be unique so that components maintain their identity across updates.
```

## Root Cause

Your database has **duplicate IDs** (UUIDs) in one or more tables. The same UUID appears in multiple rows, which violates the uniqueness constraint that should exist on primary keys.

This happens when:
1. Data was inserted manually without proper UUID generation
2. Primary key constraints are missing from tables
3. Data was copied/duplicated incorrectly

## Impact

- **React Warning**: React can't properly track components with duplicate keys
- **Potential Bugs**: Updates/deletes might affect wrong records
- **Data Integrity**: Violates database normalization rules
- **Performance**: Queries may return unexpected results

## Solution

### Quick Check (No Changes)

First, check if you have duplicates:

```powershell
cd msme-smart-logistics/backend
.\check-duplicate-ids.ps1
```

This will show you:
- Which tables have duplicates
- Which IDs are duplicated
- How many times each ID appears

### Fix Duplicates (Safe)

If duplicates are found, run the fix script:

```powershell
cd msme-smart-logistics/backend
.\fix-duplicate-ids.ps1
```

This script will:
1. ✅ **Create a backup** of your database first (safety!)
2. ✅ **Fix duplicates** by generating new UUIDs for duplicate entries
3. ✅ **Add primary key constraints** if they're missing
4. ✅ **Verify the fix** to ensure all IDs are now unique

### Manual Fix (Advanced)

If you prefer to fix manually, use the SQL script:

```powershell
# 1. Backup first
pg_dump -U postgres -d logistics_core1 > backup.sql

# 2. Run the fix
psql -U postgres -d logistics_core1 -f fix-duplicate-ids.sql
```

## What the Fix Does

### Step 1: Identifies Duplicates

Checks each table for duplicate IDs:

```sql
SELECT vehicle_id, COUNT(*) as count
FROM core.vehicles
GROUP BY vehicle_id
HAVING COUNT(*) > 1;
```

### Step 2: Fixes Duplicates

For each duplicate, keeps the first occurrence and generates new UUIDs for the rest:

```sql
WITH duplicates AS (
  SELECT vehicle_id, 
         ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY vehicle_id) as rn,
         ctid
  FROM core.vehicles
)
UPDATE core.vehicles
SET vehicle_id = gen_random_uuid()
WHERE ctid IN (
  SELECT ctid FROM duplicates WHERE rn > 1
);
```

### Step 3: Adds Primary Key Constraints

Ensures each table has a proper primary key constraint:

```sql
ALTER TABLE core.vehicles ADD PRIMARY KEY (vehicle_id);
ALTER TABLE core.drivers ADD PRIMARY KEY (driver_id);
ALTER TABLE warehouse.warehouses ADD PRIMARY KEY (warehouse_id);
-- etc.
```

## After Fixing

1. **Restart Backend Server**
   ```powershell
   cd msme-smart-logistics/backend/api-server
   npm start
   ```

2. **Refresh Frontend**
   - Open browser
   - Hard refresh: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
   - Or clear cache and reload

3. **Verify Fix**
   - The React warning should be gone
   - All data should still be visible
   - No duplicate entries in lists

## Prevention

To prevent duplicates in the future:

### 1. Always Use UUID Generation

When inserting data, use PostgreSQL's `gen_random_uuid()`:

```sql
INSERT INTO core.vehicles (vehicle_id, type, capacity_kg)
VALUES (gen_random_uuid(), 'truck', 5000);
```

### 2. Use Primary Key Constraints

Ensure all tables have primary key constraints:

```sql
ALTER TABLE core.vehicles ADD PRIMARY KEY (vehicle_id);
```

### 3. Use Backend API

Instead of inserting data directly, use the backend API which handles UUID generation automatically:

```bash
# Create vehicle via API
curl -X POST http://localhost:3000/api/vehicles \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "vehicleType": "truck",
    "capacity": {"weight": 5000}
  }'
```

## Troubleshooting

### Script Fails to Run

**Error**: `psql: command not found`

**Solution**: Add PostgreSQL to your PATH:
```powershell
$env:PATH += ";C:\Program Files\PostgreSQL\18\bin"
```

### Permission Denied

**Error**: `permission denied for table`

**Solution**: Ensure you're using the correct database user with proper permissions.

### Backup Fails

**Error**: `pg_dump: error: connection to server failed`

**Solution**: Check that PostgreSQL is running:
```powershell
Get-Service postgresql*
```

### Still See Duplicates After Fix

1. Check if the script completed successfully
2. Verify the fix was applied:
   ```powershell
   .\check-duplicate-ids.ps1
   ```
3. Restart backend and frontend
4. Clear browser cache

## Files Created

- `check-duplicate-ids.ps1` - Check for duplicates (safe, no changes)
- `fix-duplicate-ids.ps1` - Fix duplicates automatically (creates backup)
- `fix-duplicate-ids.sql` - SQL script for manual fixing

## Summary

The duplicate key warning is caused by duplicate UUIDs in your database. Run the fix script to:
1. Backup your database
2. Generate new unique IDs for duplicates
3. Add primary key constraints
4. Verify the fix

After fixing, restart your servers and the warning will be gone!
