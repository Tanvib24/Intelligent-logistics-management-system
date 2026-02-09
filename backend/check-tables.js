const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432
});

async function checkTables() {
  const client = await pool.connect();
  
  try {
    const result = await client.query(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY table_schema, table_name
    `);
    
    console.log('Tables in database:\n');
    result.rows.forEach(row => {
      console.log(`${row.table_schema}.${row.table_name}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

checkTables();
