# Duplicate Vehicle Key Fix

## Issue
React was throwing an error: "Encountered two children with the same key, `098326c4-3fd4-4652-84b1-5ab2aff8fc4c`"

## Root Cause
The database has a data integrity issue where multiple users share the same `driver_id`. Specifically:
- Driver ID: `68087b2a-610d-47ef-948a-da5f8b7c91e5`
- User 1: Jason Sanghvi (e6532775-d639-4b7d-b47e-2c1e43047799)
- User 2: Devika Ramachandran (af343447-06d0-4d08-b1f2-8565b85fb1d5)

When the vehicles controller performs a LEFT JOIN from vehicles → drivers → users, this creates duplicate rows for any vehicle assigned to that driver.

## Solution
Modified the SQL query in `vehicles.controller.ts` to use `DISTINCT ON (v.vehicle_id)` to ensure only one row per vehicle is returned:

```sql
SELECT DISTINCT ON (v.vehicle_id)
  v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
  d.driver_id,
  u.name as driver_name
FROM core.vehicles v
LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
LEFT JOIN core.users u ON u.driver_id = d.driver_id
WHERE ${whereClause}
ORDER BY v.vehicle_id, u.user_id
LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
```

The `ORDER BY v.vehicle_id, u.user_id` ensures consistent results - when multiple users share a driver_id, the one with the lower user_id is selected.

## Files Modified
- `backend/api-server/src/controllers/vehicles.controller.ts` - Added DISTINCT ON to listVehicles query

## Testing
Created test scripts to verify the fix:
- `backend/test-vehicles-duplicates.js` - Checks for duplicate vehicle IDs in query results
- `backend/investigate-duplicate.js` - Investigates the root cause of duplicates

Before fix: 20 rows returned, 19 unique vehicle IDs (1 duplicate)
After fix: 20 rows returned, 20 unique vehicle IDs (no duplicates)

## Frontend Impact
The Tracking page will now render correctly without React key warnings. Each vehicle appears only once in the sidebar list.

## Recommendation
Consider adding a database constraint to enforce one-to-one relationship between drivers and users:
```sql
ALTER TABLE core.users ADD CONSTRAINT unique_driver_id UNIQUE (driver_id);
```

This would prevent the data integrity issue from occurring in the future.
