const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432
});

async function addTestTrackingData() {
  const client = await pool.connect();
  
  try {
    console.log('Adding test tracking data...\n');

    // Get all vehicles from core schema
    const vehiclesResult = await client.query('SELECT vehicle_id, type FROM core.vehicles LIMIT 5');
    const vehicles = vehiclesResult.rows;

    if (vehicles.length === 0) {
      console.log('No vehicles found in database. Please add vehicles first.');
      return;
    }

    console.log(`Found ${vehicles.length} vehicles\n`);

    // Define some test locations around India (Mumbai, Delhi, Bangalore, etc.)
    const testLocations = [
      { lat: 19.0760, lng: 72.8777, city: 'Mumbai' },      // Mumbai
      { lat: 28.7041, lng: 77.1025, city: 'Delhi' },       // Delhi
      { lat: 12.9716, lng: 77.5946, city: 'Bangalore' },   // Bangalore
      { lat: 22.5726, lng: 88.3639, city: 'Kolkata' },     // Kolkata
      { lat: 13.0827, lng: 80.2707, city: 'Chennai' },     // Chennai
    ];

    // Add tracking data for each vehicle
    for (let i = 0; i < vehicles.length; i++) {
      const vehicle = vehicles[i];
      const location = testLocations[i % testLocations.length];
      
      // Add some random offset to make locations unique
      const lat = location.lat + (Math.random() - 0.5) * 0.1;
      const lng = location.lng + (Math.random() - 0.5) * 0.1;
      const speed = Math.floor(Math.random() * 60) + 20; // 20-80 km/h
      const heading = Math.floor(Math.random() * 360);

      const insertQuery = `
        INSERT INTO tracking.vehicle_locations (
          vehicle_id,
          location,
          speed,
          heading,
          timestamp,
          accuracy
        ) VALUES ($1, ST_SetSRID(ST_MakePoint($2, $3), 4326), $4, $5, NOW(), 10)
      `;

      await client.query(insertQuery, [vehicle.vehicle_id, lng, lat, speed, heading]);
      
      console.log(`✓ Added tracking data for Vehicle ${vehicle.vehicle_id.substring(0, 8)}... (${vehicle.type})`);
      console.log(`  Location: ${location.city} (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
      console.log(`  Speed: ${speed} km/h, Heading: ${heading}°\n`);
    }

    console.log('\n✅ Test tracking data added successfully!');
    console.log('\nYou can now view vehicle locations on the Tracking page.');

  } catch (error) {
    console.error('Error adding test tracking data:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

addTestTrackingData();
