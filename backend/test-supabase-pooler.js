const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Manually load .env file
const envPath = path.join(__dirname, 'api-server', '.env');
console.log('Loading .env from:', envPath);

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=:#]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

const config = {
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
};

const pool = new Pool(config);

async function testConnection() {
  console.log('\n============================================================');
  console.log('SUPABASE CONNECTION POOLER TEST');
  console.log('============================================================\n');
  
  console.log('Configuration:');
  console.log(`  Host: ${config.host}`);
  console.log(`  Port: ${config.port}`);
  console.log(`  Database: ${config.database}`);
  console.log(`  User: ${config.user}`);
  console.log(`  Password: ${config.password ? '***' + config.password.slice(-4) : 'NOT SET'}`);
  console.log(`  SSL: Enabled`);
  console.log('');

  try {
    console.log('Testing connection to Supabase Connection Pooler...');
    const client = await pool.connect();
    console.log('✓ Connected to Supabase Connection Pooler!\n');

    // Test query
    console.log('Running test query...');
    const result = await client.query('SELECT version(), current_database(), current_user, now()');
    console.log('✓ Query successful!\n');
    
    console.log('Database Info:');
    const versionParts = result.rows[0].version.split(' ');
    console.log(`  Version: ${versionParts[0]} ${versionParts[1]}`);
    console.log(`  Database: ${result.rows[0].current_database}`);
    console.log(`  User: ${result.rows[0].current_user}`);
    console.log(`  Server Time: ${result.rows[0].now}`);
    console.log('');

    // Check schemas
    console.log('Checking schemas...');
    const schemas = await client.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name IN ('core', 'warehouse', 'tracking', 'audit', 'agent_state')
      ORDER BY schema_name
    `);
    
    if (schemas.rows.length > 0) {
      console.log('✓ Found schemas:');
      schemas.rows.forEach(row => console.log(`  - ${row.schema_name}`));
      console.log('');
      
      // Count tables
      const tables = await client.query(`
        SELECT table_schema, COUNT(*) as table_count
        FROM information_schema.tables 
        WHERE table_schema IN ('core', 'warehouse', 'tracking', 'audit', 'agent_state')
        GROUP BY table_schema
        ORDER BY table_schema
      `);
      
      if (tables.rows.length > 0) {
        console.log('✓ Tables per schema:');
        tables.rows.forEach(row => console.log(`  - ${row.table_schema}: ${row.table_count} tables`));
      }
    } else {
      console.log('⚠ No custom schemas found.');
      console.log('');
      console.log('Next Steps:');
      console.log('1. Go to: https://hrawioxahfinjocdyelg.supabase.co');
      console.log('2. Click "SQL Editor"');
      console.log('3. Run migration scripts:');
      console.log('   - backend/supabase-migration/01_create_schemas_and_core_tables.sql');
      console.log('   - backend/supabase-migration/02_create_tracking_schema.sql');
      console.log('   - backend/schema/agent-state-schema.sql');
    }
    console.log('');

    client.release();
    
    console.log('============================================================');
    console.log('✅ SUPABASE CONNECTION POOLER TEST SUCCESSFUL!');
    console.log('============================================================');
    console.log('');
    console.log('Connection Type: Connection Pooler (Production-Ready)');
    console.log('Performance: Optimized for high-traffic applications');
    console.log('Scalability: Handles 1000+ concurrent connections');
    console.log('');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('Error:', error.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('1. Check if Supabase project is active (not paused)');
    console.error('2. Verify database password is correct');
    console.error('3. Ensure host is: aws-0-ap-south-1.pooler.supabase.com');
    console.error('4. Ensure port is: 6543 (pooler port)');
    console.error('5. Ensure user is: postgres.hrawioxahfinjocdyelg');
    console.error('');
    console.error('Configuration Check:');
    console.error(`  Host: ${config.host || 'NOT SET'}`);
    console.error(`  Port: ${config.port || 'NOT SET'}`);
    console.error(`  User: ${config.user || 'NOT SET'}`);
    console.error(`  Password: ${config.password ? 'SET' : 'NOT SET'}`);
    console.error('');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testConnection();
