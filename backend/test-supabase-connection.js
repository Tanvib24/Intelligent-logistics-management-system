const { Pool } = require('pg');
const path = require('path');

// Load environment variables from api-server/.env
require('dotenv').config({ path: path.join(__dirname, 'api-server', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

async function testConnection() {
  console.log('\n============================================================');
  console.log('SUPABASE CONNECTION TEST');
  console.log('============================================================\n');
  
  console.log('Configuration:');
  console.log(`  Host: ${process.env.DB_HOST}`);
  console.log(`  Port: ${process.env.DB_PORT}`);
  console.log(`  Database: ${process.env.DB_NAME}`);
  console.log(`  User: ${process.env.DB_USER}`);
  console.log(`  Password: ${process.env.DB_PASSWORD ? '***' + process.env.DB_PASSWORD.slice(-4) : 'NOT SET'}`);
  console.log('');

  try {
    console.log('Testing connection...');
    const client = await pool.connect();
    console.log('✓ Connected to Supabase!\n');

    // Test query
    console.log('Running test query...');
    const result = await client.query('SELECT version(), current_database(), current_user');
    console.log('✓ Query successful!\n');
    
    console.log('Database Info:');
    console.log(`  Version: ${result.rows[0].version.split(' ')[0]} ${result.rows[0].version.split(' ')[1]}`);
    console.log(`  Database: ${result.rows[0].current_database}`);
    console.log(`  User: ${result.rows[0].current_user}`);
    console.log('');

    // Check schemas
    console.log('Checking schemas...');
    const schemas = await client.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name IN ('core', 'warehouse', 'tracking', 'audit')
      ORDER BY schema_name
    `);
    
    if (schemas.rows.length > 0) {
      console.log('✓ Found schemas:');
      schemas.rows.forEach(row => console.log(`  - ${row.schema_name}`));
    } else {
      console.log('⚠ No custom schemas found. You need to run migration scripts.');
    }
    console.log('');

    client.release();
    
    console.log('============================================================');
    console.log('✅ SUPABASE CONNECTION SUCCESSFUL!');
    console.log('============================================================\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('Error:', error.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('1. Check if Supabase project is active (not paused)');
    console.error('2. Verify database password is correct');
    console.error('3. Ensure host is: db.hrawioxahfinjocdyelg.supabase.co');
    console.error('4. Check if you need to run migration scripts');
    console.error('');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testConnection();
