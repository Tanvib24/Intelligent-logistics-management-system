const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function testVehiclesDuplicates() {
  try {
    console.log('Testing for duplicate vehicle IDs in query...\n');

    // Run the same query as the listVehicles controller (with DISTINCT ON fix)
    const result = await pool.query(`
      SELECT DISTINCT ON (v.vehicle_id)
        v.vehicle_id, v.type, v.capacity_kg, v.fuel_type,
        d.driver_id,
        u.name as driver_name
      FROM core.vehicles v
      LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
      LEFT JOIN core.users u ON u.driver_id = d.driver_id
      WHERE 1=1
      ORDER BY v.vehicle_id, u.user_id
      LIMIT 20
    `);

    console.log(`Total rows returned: ${result.rows.length}`);
    
    // Check for duplicates
    const vehicleIds = result.rows.map(row => row.vehicle_id);
    const uniqueIds = [...new Set(vehicleIds)];
    
    console.log(`Unique vehicle IDs: ${uniqueIds.length}`);
    
    if (vehicleIds.length !== uniqueIds.length) {
      console.log('\n⚠️  DUPLICATES FOUND!\n');
      
      // Find which IDs are duplicated
      const counts = {};
      vehicleIds.forEach(id => {
        counts[id] = (counts[id] || 0) + 1;
      });
      
      Object.entries(counts).forEach(([id, count]) => {
        if (count > 1) {
          console.log(`Vehicle ID ${id} appears ${count} times`);
          
          // Show the duplicate rows
          const dupes = result.rows.filter(row => row.vehicle_id === id);
          console.log('Duplicate rows:');
          dupes.forEach((row, idx) => {
            console.log(`  ${idx + 1}. driver_id: ${row.driver_id}, driver_name: ${row.driver_name}`);
          });
          console.log('');
        }
      });
    } else {
      console.log('\n✅ No duplicates found');
    }

    // Show sample data
    console.log('\nSample data (first 5 rows):');
    result.rows.slice(0, 5).forEach((row, idx) => {
      console.log(`${idx + 1}. vehicle_id: ${row.vehicle_id}, driver_id: ${row.driver_id}, driver_name: ${row.driver_name}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

testVehiclesDuplicates();
