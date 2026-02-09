// Check actual database schema
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115'
});

async function checkSchema() {
  try {
    const client = await pool.connect();

    console.log('\n=== SHIPMENTS TABLE ===');
    const shipments = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'core' AND table_name = 'shipments'
      ORDER BY ordinal_position
    `);
    shipments.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log('\n=== VEHICLES TABLE ===');
    const vehicles = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'core' AND table_name = 'vehicles'
      ORDER BY ordinal_position
    `);
    vehicles.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log('\n=== DRIVERS TABLE ===');
    const drivers = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'core' AND table_name = 'drivers'
      ORDER BY ordinal_position
    `);
    drivers.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    console.log('\n=== USERS TABLE ===');
    const users = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'core' AND table_name = 'users'
      ORDER BY ordinal_position
    `);
    users.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

    client.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkSchema();
