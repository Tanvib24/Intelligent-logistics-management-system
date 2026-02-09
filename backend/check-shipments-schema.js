const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432
});

async function checkSchema() {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'core' AND table_name = 'shipments'
      ORDER BY ordinal_position
    `);
    
    console.log('Shipments table columns:');
    console.log(JSON.stringify(result.rows, null, 2));
    
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

checkSchema();
