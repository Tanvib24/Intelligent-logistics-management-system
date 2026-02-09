const { Pool } = require('pg');
require('dotenv').config({ path: 'api-server/.env' });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
});

async function checkIndexes() {
  try {
    const result = await pool.query(`
      SELECT 
        schemaname,
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'tracking'
      ORDER BY tablename, indexname
    `);
    
    console.log('\nTracking Schema Indexes:\n');
    result.rows.forEach(row => {
      console.log(`Table: ${row.tablename}`);
      console.log(`  Index: ${row.indexname}`);
      console.log(`  Type: ${row.indexdef.includes('GIST') ? 'GIST (Spatial)' : 'Regular'}`);
      console.log();
    });
    
    const gistIndexes = result.rows.filter(r => r.indexdef.includes('GIST'));
    console.log(`Total GIST indexes: ${gistIndexes.length}`);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkIndexes();
