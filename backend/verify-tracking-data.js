const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432
});

async function verifyTrackingData() {
  const client = await pool.connect();
  
  try {
    console.log('Verifying tracking data in database...\n');

    // Check tracking data
    const trackingResult = await client.query(`
      SELECT 
        v.vehicle_id,
        v.type,
        vl.location,
        ST_X(vl.location::geometry) as longitude,
        ST_Y(vl.location::geometry) as latitude,
        vl.speed,
        vl.heading,
        vl.timestamp
      FROM core.vehicles v
      LEFT JOIN tracking.vehicle_locations vl ON v.vehicle_id = vl.vehicle_id
      WHERE vl.location IS NOT NULL
      LIMIT 10
    `);

    console.log(`Found ${trackingResult.rows.length} vehicles with tracking data:\n`);
    
    trackingResult.rows.forEach((row, index) => {
      console.log(`${index + 1}. Vehicle: ${row.vehicle_id.substring(0, 8)}... (${row.type})`);
      console.log(`   Location: (${row.latitude}, ${row.longitude})`);
      console.log(`   Speed: ${row.speed} km/h, Heading: ${row.heading}°`);
      console.log(`   Timestamp: ${row.timestamp}\n`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

verifyTrackingData();
