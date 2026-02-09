# Tracking Display Fix

## Issue
The tracking page shows all vehicles as "Offline" even though tracking data exists in the database.

## Root Cause
The `/api/vehicles` endpoint in `vehicles.controller.ts` doesn't join with the `tracking.vehicle_locations` table, so it returns `current_location: null` for all vehicles.

## Verification
Tracking data IS in the database (verified with `verify-tracking-data.js`):
- 5 vehicles have tracking data
- Locations are in Mumbai, Delhi, Bangalore, Kolkata, and Chennai
- Data includes speed, heading, and timestamps

## Solution
Update the `listVehicles` function in `msme-smart-logistics/backend/api-server/src/controllers/vehicles.controller.ts`:

### Current Query (line ~198):
```typescript
const vehiclesResult = await query(
  `SELECT DISTINCT ON (v.vehicle_id) v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
     d.driver_id,
     u.name as driver_name
   FROM core.vehicles v
   LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
   LEFT JOIN core.users u ON u.driver_id = d.driver_id
   WHERE ${whereClause}
   ORDER BY v.vehicle_id, u.user_id LIMIT ${paramIndex} OFFSET ${paramIndex + 1}`,
  [...params, limitNum, offset]
);
```

### Updated Query (ADD tracking join):
```typescript
const vehiclesResult = await query(
  `SELECT DISTINCT ON (v.vehicle_id) v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
     d.driver_id,
     u.name as driver_name,
     ST_X(vl.location::geometry) as longitude,
     ST_Y(vl.location::geometry) as latitude,
     vl.speed,
     vl.heading,
     vl.timestamp
   FROM core.vehicles v
   LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
   LEFT JOIN core.users u ON u.driver_id = d.driver_id
   LEFT JOIN tracking.vehicle_locations vl ON v.vehicle_id = vl.vehicle_id
   WHERE ${whereClause}
   ORDER BY v.vehicle_id, vl.timestamp DESC NULLS LAST, u.user_id LIMIT ${paramIndex} OFFSET ${paramIndex + 1}`,
  [...params, limitNum, offset]
);
```

### Update Response Mapping (line ~210):
```typescript
successResponse(res, {
  vehicles: vehiclesResult.rows.map(row => ({
    id: row.vehicle_id,
    registrationNumber: row.vehicle_id,
    type: row.type,
    capacity: row.capacity_kg,
    status: 'available',
    currentLocation: row.latitude && row.longitude ? {
      location: {
        lat: parseFloat(row.latitude),
        lng: parseFloat(row.longitude)
      },
      speed: row.speed,
      heading: row.heading,
      timestamp: row.timestamp
    } : null,
    fuelType: row.fuel_type,
    driver: row.driver_id ? {
      id: row.driver_id,
      name: row.driver_name
    } : null,
  })),
  pagination: {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  },
});
```

## Steps to Apply Fix

1. Open `msme-smart-logistics/backend/api-server/src/controllers/vehicles.controller.ts`
2. Find the `listVehicles` function (around line 160)
3. Update the SQL query to include the tracking join (see above)
4. Update the response mapping to include `currentLocation` (see above)
5. Rebuild the backend:
   ```bash
   cd msme-smart-logistics/backend/api-server
   npm run build
   ```
6. Restart the backend server
7. Refresh the tracking page

## Expected Result
After applying the fix:
- Vehicles with tracking data will show as "Active" (green badge)
- Vehicle markers will appear on the map at their locations
- Clicking a vehicle in the sidebar will center the map on that vehicle
- Vehicle details will show speed, heading, and last update time

## Test Scripts
- `verify-tracking-data.js` - Verify tracking data is in database
- `test-vehicles-tracking-api.js` - Test the API response
- `add-test-tracking-data.js` - Add more test tracking data if needed
