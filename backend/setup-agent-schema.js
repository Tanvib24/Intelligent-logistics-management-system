// ============================================================================
// Setup Agent State Schema - Node.js Script
// ============================================================================
// This script creates the agent state tables in the PostgreSQL database.
// ============================================================================

require('dotenv').config({ path: './api-server/.env' });
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

console.log('=== Agent State Schema Setup ===\n');

// Create database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

console.log(`Database: ${process.env.DB_NAME}`);
console.log(`Host: ${process.env.DB_HOST}`);
console.log(`User: ${process.env.DB_USER}\n`);

async function setupSchema() {
  const client = await pool.connect();
  
  try {
    // Read the schema file
    const schemaFile = path.join(__dirname, 'schema', 'agent-state-schema.sql');
    const schemaSql = fs.readFileSync(schemaFile, 'utf8');
    
    console.log('Running agent state schema script...\n');
    
    // Execute the schema
    await client.query(schemaSql);
    
    console.log('\n=== Schema Setup Complete ===\n');
    console.log('Created tables:');
    console.log('  - tracking.agent_metrics');
    console.log('  - tracking.agent_proposals');
    console.log('  - tracking.audit_records\n');
    console.log('The agents can now persist their state to the database.\n');
    
  } catch (error) {
    console.error('\nError: Schema setup failed');
    console.error(error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

setupSchema();
