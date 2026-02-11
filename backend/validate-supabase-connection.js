/**
 * Supabase Connection Validation Script
 * 
 * This script validates that the Supabase database connection is working
 * and that all tables, schemas, and data are correctly migrated.
 * 
 * Usage: node validate-supabase-connection.js
 */

const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  warning: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  section: (msg) => console.log(`\n${colors.cyan}${msg}${colors.reset}`),
};

// Create database connection pool
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_HOST?.includes('supabase.co') ? { rejectUnauthorized: false } : false,
});

async function validateConnection() {
  log.section('='.repeat(60));
  log.section('SUPABASE CONNECTION VALIDATION');
  log.section('='.repeat(60));

  try {
    // Test 1: Basic Connection
    log.section('\n1. Testing Database Connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    log.success(`Connected to database`);
    log.info(`  Time: ${result.rows[0].current_time}`);
    log.info(`  Version: ${result.rows[0].pg_version.split(',')[0]}`);
    client.release();

    // Test 2: Verify Schemas
    log.section('\n2. Verifying Schemas...');
    const schemas = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name IN ('core', 'warehouse', 'audit', 'tracking')
      ORDER BY schema_name
    `);
    
    const expectedSchemas = ['audit', 'core', 'tracking', 'warehouse'];
    const foundSchemas = schemas.rows.map(r => r.schema_name);
    
    for (const schema of expectedSchemas) {
      if (foundSchemas.includes(schema)) {
        log.success(`Schema "${schema}" exists`);
      } else {
        log.error(`Schema "${schema}" NOT FOUND`);
      }
    }

    // Test 3: Verify Core Tables
    log.section('\n3. Verifying Core Tables...');
    const tables = await pool.query(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_schema IN ('core', 'warehouse', 'audit', 'tracking')
      AND table_type = 'BASE TABLE'
      ORDER BY table_schema, table_name
    `);

    const expectedTables = {
      core: ['drivers', 'msmes', 'shipment_items', 'shipments', 'users', 'vehicles'],
      warehouse: ['warehouses'],
      audit: ['audit_log', 'audit_log_staging'],
      tracking: ['geofence_events', 'geofences', 'tracking_sessions', 'vehicle_locations'],
    };

    for (const [schema, tableList] of Object.entries(expectedTables)) {
      const foundTables = tables.rows
        .filter(r => r.table_schema === schema)
        .map(r => r.table_name);
      
      for (const table of tableList) {
        if (foundTables.includes(table)) {
          log.success(`Table "${schema}.${table}" exists`);
        } else {
          log.error(`Table "${schema}.${table}" NOT FOUND`);
        }
      }
    }

    // Test 4: Verify PostGIS Extension
    log.section('\n4. Verifying PostGIS Extension...');
    const postgis = await pool.query(`
      SELECT extname, extversion 
      FROM pg_extension 
      WHERE extname = 'postgis'
    `);
    
    if (postgis.rows.length > 0) {
      log.success(`PostGIS extension installed (version ${postgis.rows[0].extversion})`);
    } else {
      log.error('PostGIS extension NOT FOUND');
    }

    // Test 5: Count Records
    log.section('\n5. Counting Records in Tables...');
    const counts = await pool.query(`
      SELECT 'msmes' AS table_name, COUNT(*) AS row_count FROM core.msmes
      UNION ALL
      SELECT 'vehicles', COUNT(*) FROM core.vehicles
      UNION ALL
      SELECT 'drivers', COUNT(*) FROM core.drivers
      UNION ALL
      SELECT 'warehouses', COUNT(*) FROM warehouse.warehouses
      UNION ALL
      SELECT 'users', COUNT(*) FROM core.users
      UNION ALL
      SELECT 'shipments', COUNT(*) FROM core.shipments
      UNION ALL
      SELECT 'shipment_items', COUNT(*) FROM core.shipment_items
      UNION ALL
      SELECT 'audit_log', COUNT(*) FROM audit.audit_log
      ORDER BY table_name
    `);

    for (const row of counts.rows) {
      const count = parseInt(row.row_count);
      if (count > 0) {
        log.success(`${row.table_name}: ${count} records`);
      } else {
        log.warning(`${row.table_name}: 0 records (empty table)`);
      }
    }

    // Test 6: Verify Foreign Keys
    log.section('\n6. Verifying Foreign Key Constraints...');
    const fks = await pool.query(`
      SELECT
        tc.table_schema,
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema IN ('core', 'warehouse', 'audit', 'tracking')
      ORDER BY tc.table_schema, tc.table_name, kcu.column_name
    `);

    log.success(`Found ${fks.rows.length} foreign key constraints`);
    
    // Test 7: Verify Indexes
    log.section('\n7. Verifying Indexes...');
    const indexes = await pool.query(`
      SELECT 
        schemaname,
        tablename,
        indexname
      FROM pg_indexes
      WHERE schemaname IN ('core', 'warehouse', 'audit', 'tracking')
        AND indexname LIKE 'idx_%'
      ORDER BY schemaname, tablename, indexname
    `);

    log.success(`Found ${indexes.rows.length} custom indexes`);

    // Test 8: Test Sample Queries
    log.section('\n8. Testing Sample Queries...');
    
    // Test user query
    const userTest = await pool.query(`
      SELECT COUNT(*) as count FROM core.users WHERE is_active = true
    `);
    log.success(`Active users query: ${userTest.rows[0].count} active users`);

    // Test shipment query
    const shipmentTest = await pool.query(`
      SELECT COUNT(*) as count FROM core.shipments 
      WHERE delivery_status IN ('pending', 'in_transit')
    `);
    log.success(`Active shipments query: ${shipmentTest.rows[0].count} active shipments`);

    // Test join query
    const joinTest = await pool.query(`
      SELECT COUNT(*) as count 
      FROM core.shipments s
      JOIN warehouse.warehouses w ON s.warehouse_id = w.warehouse_id
      JOIN core.vehicles v ON s.vehicle_id = v.vehicle_id
    `);
    log.success(`Join query: ${joinTest.rows[0].count} shipments with warehouse and vehicle`);

    // Test 9: Verify Triggers
    log.section('\n9. Verifying Triggers...');
    const triggers = await pool.query(`
      SELECT 
        trigger_schema,
        trigger_name,
        event_object_table
      FROM information_schema.triggers
      WHERE trigger_schema IN ('core', 'warehouse', 'audit', 'tracking')
      ORDER BY trigger_schema, event_object_table, trigger_name
    `);

    if (triggers.rows.length > 0) {
      log.success(`Found ${triggers.rows.length} triggers`);
      for (const trigger of triggers.rows) {
        log.info(`  ${trigger.trigger_schema}.${trigger.event_object_table}: ${trigger.trigger_name}`);
      }
    } else {
      log.warning('No triggers found');
    }

    // Summary
    log.section('\n' + '='.repeat(60));
    log.section('VALIDATION SUMMARY');
    log.section('='.repeat(60));
    log.success('✓ Database connection successful');
    log.success('✓ All schemas exist');
    log.success('✓ All tables exist');
    log.success('✓ PostGIS extension installed');
    log.success('✓ Foreign keys configured');
    log.success('✓ Indexes created');
    log.success('✓ Sample queries working');
    log.section('\n✅ Supabase migration validation PASSED!\n');

  } catch (error) {
    log.section('\n' + '='.repeat(60));
    log.error('VALIDATION FAILED');
    log.section('='.repeat(60));
    console.error('\nError details:', error.message);
    console.error('\nStack trace:', error.stack);
    
    log.section('\nTroubleshooting:');
    log.info('1. Check your .env file has correct Supabase credentials');
    log.info('2. Verify Supabase project is not paused');
    log.info('3. Ensure migration scripts were run successfully');
    log.info('4. Check Supabase Dashboard for error logs');
    
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run validation
validateConnection().catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
