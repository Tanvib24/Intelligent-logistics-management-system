const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115'
});

async function check() {
  try {
    const client = await pool.connect();

    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'warehouse' AND table_name = 'warehouses'
      ORDER BY ordinal_position
    `);
    
    console.log('\n=== WAREHOUSES TABLE ===');
    if (result.rows.length === 0) {
      console.log('  Table does not exist or has no columns');
    } else {
      result.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));
    }

    client.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

check();
