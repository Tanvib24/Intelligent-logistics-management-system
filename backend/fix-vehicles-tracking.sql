-- Check if tracking data exists
SELECT 
  v.vehicle_id,
  v.type,
  vl.location,
  ST_X(vl.location::geometry) as longitude,
  ST_Y(vl.location::geometry) as latitude,
  vl.speed,
  vl.timestamp
FROM core.vehicles v
LEFT JOIN tracking.vehicle_locations vl ON v.vehicle_id = vl.vehicle_id
WHERE vl.location IS NOT NULL
LIMIT 10;
