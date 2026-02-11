// Verify agent state schema tables
require('dotenv').config({ path: './api-server/.env' });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function verifySchema() {
  const client = await pool.connect();
  
  try {
    console.log('=== Verifying Agent State Schema ===\n');
    
    // Check tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'tracking' 
        AND table_name IN ('agent_metrics', 'agent_proposals', 'audit_records')
      ORDER BY table_name
    `);
    
    console.log('Tables created:');
    tablesResult.rows.forEach(row => {
      console.log(`  ✓ tracking.${row.table_name}`);
    });
    
    // Check indexes
    const indexesResult = await client.query(`
      SELECT tablename, indexname
      FROM pg_indexes
      WHERE schemaname = 'tracking'
        AND tablename IN ('agent_metrics', 'agent_proposals', 'audit_records')
      ORDER BY tablename, indexname
    `);
    
    console.log('\nIndexes created:');
    indexesResult.rows.forEach(row => {
      console.log(`  ✓ ${row.tablename}.${row.indexname}`);
    });
    
    // Check columns for agent_metrics
    const metricsColumns = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'tracking' 
        AND table_name = 'agent_metrics'
      ORDER BY ordinal_position
    `);
    
    console.log('\nAgent Metrics columns:');
    metricsColumns.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });
    
    console.log('\n✓ Schema verification complete!\n');
    
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

verifySchema();
