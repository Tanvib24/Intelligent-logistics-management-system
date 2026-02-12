const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

// Try direct connection (port 5432) instead of pooler (port 6543)
const pool = new Pool({
  host: 'aws-0-ap-south-1.pooler.supabase.com'.replace('.pooler', ''),
  port: 5432,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000
});

async function testConnection() {
  try {
    console.log('Testing DIRECT connection (port 5432)...');
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Connected successfully!');
    console.log('Current time:', result.rows[0].now);
    
    const schemas = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
      ORDER BY schema_name
    `);
    
    console.log('\n📁 Schemas found:', schemas.rows.length);
    schemas.rows.forEach(row => console.log('  -', row.schema_name));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
