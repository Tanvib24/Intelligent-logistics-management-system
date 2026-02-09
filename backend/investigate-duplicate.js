const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function investigate() {
  try {
    const vehicleId = '098326c4-3fd4-4652-84b1-5ab2aff8fc4c';
    const driverId = '68087b2a-610d-47ef-948a-da5f8b7c91e5';

    console.log('Investigating duplicate vehicle issue...\n');

    // Check the vehicle
    console.log('1. Vehicle record:');
    const vehicle = await pool.query(
      'SELECT * FROM core.vehicles WHERE vehicle_id = $1',
      [vehicleId]
    );
    console.log(vehicle.rows);

    // Check the driver
    console.log('\n2. Driver record:');
    const driver = await pool.query(
      'SELECT * FROM core.drivers WHERE driver_id = $1',
      [driverId]
    );
    console.log(driver.rows);

    // Check users with this driver_id
    console.log('\n3. Users with this driver_id:');
    const users = await pool.query(
      'SELECT user_id, name, email, driver_id FROM core.users WHERE driver_id = $1',
      [driverId]
    );
    console.log(users.rows);
    console.log(`Found ${users.rows.length} users with driver_id ${driverId}`);

    // Check the full join result
    console.log('\n4. Full JOIN result for this vehicle:');
    const fullJoin = await pool.query(`
      SELECT 
        v.vehicle_id, v.type,
        d.driver_id,
        u.user_id, u.name as driver_name, u.email
      FROM core.vehicles v
      LEFT JOIN core.drivers d ON v.vehicle_id = d.vehicle_id
      LEFT JOIN core.users u ON u.driver_id = d.driver_id
      WHERE v.vehicle_id = $1
    `, [vehicleId]);
    console.log(fullJoin.rows);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

investigate();
