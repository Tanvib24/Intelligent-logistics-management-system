// Quick test script to check if API can retrieve data from database
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function testData() {
  try {
    console.log('🔍 Testing database connection and data...\n');

    // Test vehicles
    const vehicles = await pool.query('SELECT * FROM core.vehicles LIMIT 5');
    console.log(`✅ Vehicles table: ${vehicles.rows.length} rows found`);
    if (vehicles.rows.length > 0) {
      console.log('   Sample:', JSON.stringify(vehicles.rows[0], null, 2));
    }

    // Test drivers
    const drivers = await pool.query('SELECT * FROM core.drivers LIMIT 5');
    console.log(`\n✅ Drivers table: ${drivers.rows.length} rows found`);
    if (drivers.rows.length > 0) {
      console.log('   Sample:', JSON.stringify(drivers.rows[0], null, 2));
    }

    // Test warehouses
    const warehouses = await pool.query('SELECT * FROM warehouse.warehouses LIMIT 5');
    console.log(`\n✅ Warehouses table: ${warehouses.rows.length} rows found`);
    if (warehouses.rows.length > 0) {
      console.log('   Sample:', JSON.stringify(warehouses.rows[0], null, 2));
    }

    // Test shipments
    const shipments = await pool.query('SELECT * FROM core.shipments LIMIT 5');
    console.log(`\n✅ Shipments table: ${shipments.rows.length} rows found`);
    if (shipments.rows.length > 0) {
      console.log('   Sample:', JSON.stringify(shipments.rows[0], null, 2));
    }

    // Test users
    const users = await pool.query('SELECT user_id, email, name, role FROM core.users LIMIT 5');
    console.log(`\n✅ Users table: ${users.rows.length} rows found`);
    if (users.rows.length > 0) {
      console.log('   Sample:', JSON.stringify(users.rows[0], null, 2));
    }

    console.log('\n✅ Database connection successful!');
    console.log('\n📊 Summary:');
    console.log(`   - Vehicles: ${vehicles.rows.length}`);
    console.log(`   - Drivers: ${drivers.rows.length}`);
    console.log(`   - Warehouses: ${warehouses.rows.length}`);
    console.log(`   - Shipments: ${shipments.rows.length}`);
    console.log(`   - Users: ${users.rows.length}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('   Details:', error);
  } finally {
    await pool.end();
  }
}

testData();
