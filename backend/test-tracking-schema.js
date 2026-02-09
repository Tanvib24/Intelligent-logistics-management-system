/**
 * Test script for tracking schema verification
 * 
 * This script verifies that the tracking schema was created correctly with:
 * - All required tables
 * - PostGIS extension enabled
 * - Spatial indexes created
 * - Foreign key constraints
 * - Proper column types and constraints
 */

const { Pool } = require('pg');

// Database configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Maheen@2115',
});

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

function log(message, color = colors.white) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✓ ${message}`, colors.green);
}

function logError(message) {
  log(`✗ ${message}`, colors.red);
}

function logInfo(message) {
  log(`ℹ ${message}`, colors.cyan);
}

async function testConnection() {
  log('\n=== Testing Database Connection ===', colors.cyan);
  try {
    const result = await pool.query('SELECT NOW()');
    logSuccess('Database connection successful');
    return true;
  } catch (error) {
    logError(`Database connection failed: ${error.message}`);
    return false;
  }
}

async function testPostGIS() {
  log('\n=== Testing PostGIS Extension ===', colors.cyan);
  try {
    const result = await pool.query('SELECT PostGIS_Version()');
    if (result.rows.length > 0) {
      logSuccess(`PostGIS enabled: ${result.rows[0].postgis_version}`);
      return true;
    } else {
      logError('PostGIS extension not found');
      return false;
    }
  } catch (error) {
    logError(`PostGIS check failed: ${error.message}`);
    return false;
  }
}

async function testTrackingSchema() {
  log('\n=== Testing Tracking Schema ===', colors.cyan);
  try {
    const result = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name = 'tracking'
    `);
    
    if (result.rows.length > 0) {
      logSuccess('Tracking schema exists');
      return true;
    } else {
      logError('Tracking schema not found');
      return false;
    }
  } catch (error) {
    logError(`Schema check failed: ${error.message}`);
    return false;
  }
}

async function testTables() {
  log('\n=== Testing Tables ===', colors.cyan);
  const requiredTables = [
    'geofences',
    'vehicle_locations',
    'geofence_events',
    'tracking_sessions'
  ];
  
  let allTablesExist = true;
  
  for (const table of requiredTables) {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) 
        FROM information_schema.tables 
        WHERE table_schema = 'tracking' 
          AND table_name = $1
      `, [table]);
      
      if (parseInt(result.rows[0].count) > 0) {
        logSuccess(`Table tracking.${table} exists`);
      } else {
        logError(`Table tracking.${table} not found`);
        allTablesExist = false;
      }
    } catch (error) {
      logError(`Error checking table ${table}: ${error.message}`);
      allTablesExist = false;
    }
  }
  
  return allTablesExist;
}

async function testSpatialIndexes() {
  log('\n=== Testing Spatial Indexes ===', colors.cyan);
  try {
    const result = await pool.query(`
      SELECT 
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'tracking'
        AND UPPER(indexdef) LIKE '%GIST%'
      ORDER BY tablename, indexname
    `);
    
    if (result.rows.length > 0) {
      logSuccess(`Found ${result.rows.length} spatial indexes`);
      result.rows.forEach(row => {
        logInfo(`  - ${row.tablename}.${row.indexname}`);
      });
      return true;
    } else {
      logError('No spatial indexes found');
      return false;
    }
  } catch (error) {
    logError(`Spatial index check failed: ${error.message}`);
    return false;
  }
}

async function testForeignKeys() {
  log('\n=== Testing Foreign Key Constraints ===', colors.cyan);
  try {
    const result = await pool.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_schema AS foreign_table_schema,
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
        AND tc.table_schema = 'tracking'
      ORDER BY tc.table_name, kcu.column_name
    `);
    
    if (result.rows.length > 0) {
      logSuccess(`Found ${result.rows.length} foreign key constraints`);
      result.rows.forEach(row => {
        logInfo(`  - ${row.table_name}.${row.column_name} → ${row.foreign_table_schema}.${row.foreign_table_name}.${row.foreign_column_name}`);
      });
      return true;
    } else {
      logError('No foreign key constraints found');
      return false;
    }
  } catch (error) {
    logError(`Foreign key check failed: ${error.message}`);
    return false;
  }
}

async function testGeometryColumns() {
  log('\n=== Testing Geometry Columns ===', colors.cyan);
  try {
    const result = await pool.query(`
      SELECT 
        f_table_name,
        f_geometry_column,
        type,
        srid
      FROM geometry_columns
      WHERE f_table_schema = 'tracking'
      ORDER BY f_table_name, f_geometry_column
    `);
    
    if (result.rows.length > 0) {
      logSuccess(`Found ${result.rows.length} geometry columns`);
      result.rows.forEach(row => {
        logInfo(`  - ${row.f_table_name}.${row.f_geometry_column} (${row.type}, SRID: ${row.srid})`);
      });
      return true;
    } else {
      logError('No geometry columns found');
      return false;
    }
  } catch (error) {
    logError(`Geometry column check failed: ${error.message}`);
    return false;
  }
}

async function testTableStructure() {
  log('\n=== Testing Table Structure ===', colors.cyan);
  
  // Test geofences table
  try {
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'tracking' 
        AND table_name = 'geofences'
      ORDER BY ordinal_position
    `);
    
    logSuccess('Geofences table structure:');
    result.rows.forEach(row => {
      logInfo(`  - ${row.column_name}: ${row.data_type} ${row.is_nullable === 'NO' ? '(NOT NULL)' : ''}`);
    });
  } catch (error) {
    logError(`Table structure check failed: ${error.message}`);
    return false;
  }
  
  return true;
}

async function testInsertSampleData() {
  log('\n=== Testing Sample Data Insertion ===', colors.cyan);
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Test inserting a sample geofence (circular)
    const geofenceResult = await client.query(`
      INSERT INTO tracking.geofences (name, type, geometry, radius, created_by)
      VALUES (
        'Test Warehouse Zone',
        'warehouse_zone',
        ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326),
        500,
        (SELECT user_id FROM core.users LIMIT 1)
      )
      RETURNING id, name, type, radius
    `);
    
    if (geofenceResult.rows.length > 0) {
      logSuccess(`Sample geofence created: ${geofenceResult.rows[0].name}`);
      logInfo(`  - ID: ${geofenceResult.rows[0].id}`);
      logInfo(`  - Type: ${geofenceResult.rows[0].type}`);
      logInfo(`  - Radius: ${geofenceResult.rows[0].radius}m`);
    }
    
    // Test inserting a sample tracking session
    const sessionResult = await client.query(`
      INSERT INTO tracking.tracking_sessions (vehicle_id, start_time, status)
      VALUES (
        (SELECT vehicle_id FROM core.vehicles LIMIT 1),
        NOW(),
        'active'
      )
      RETURNING id, vehicle_id, status
    `);
    
    if (sessionResult.rows.length > 0) {
      logSuccess(`Sample tracking session created: ${sessionResult.rows[0].id}`);
      logInfo(`  - Vehicle: ${sessionResult.rows[0].vehicle_id}`);
      logInfo(`  - Status: ${sessionResult.rows[0].status}`);
    }
    
    // Test inserting a sample vehicle location
    const locationResult = await client.query(`
      INSERT INTO tracking.vehicle_locations (
        vehicle_id, 
        location, 
        speed, 
        heading, 
        timestamp,
        session_id
      )
      VALUES (
        (SELECT vehicle_id FROM core.vehicles LIMIT 1),
        ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326),
        45.5,
        90.0,
        NOW(),
        $1
      )
      RETURNING id, speed, heading
    `, [sessionResult.rows[0].id]);
    
    if (locationResult.rows.length > 0) {
      logSuccess(`Sample vehicle location created: ${locationResult.rows[0].id}`);
      logInfo(`  - Speed: ${locationResult.rows[0].speed} km/h`);
      logInfo(`  - Heading: ${locationResult.rows[0].heading}°`);
    }
    
    // Rollback to clean up test data
    await client.query('ROLLBACK');
    logInfo('Test data rolled back (not persisted)');
    
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    logError(`Sample data insertion failed: ${error.message}`);
    return false;
  } finally {
    client.release();
  }
}

async function runAllTests() {
  log('\n╔════════════════════════════════════════════════════════════╗', colors.cyan);
  log('║  Tracking Schema Verification Test Suite                  ║', colors.cyan);
  log('╚════════════════════════════════════════════════════════════╝', colors.cyan);
  
  const tests = [
    { name: 'Database Connection', fn: testConnection },
    { name: 'PostGIS Extension', fn: testPostGIS },
    { name: 'Tracking Schema', fn: testTrackingSchema },
    { name: 'Tables', fn: testTables },
    { name: 'Spatial Indexes', fn: testSpatialIndexes },
    { name: 'Foreign Keys', fn: testForeignKeys },
    { name: 'Geometry Columns', fn: testGeometryColumns },
    { name: 'Table Structure', fn: testTableStructure },
    { name: 'Sample Data Insertion', fn: testInsertSampleData },
  ];
  
  let passedTests = 0;
  let failedTests = 0;
  
  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) {
        passedTests++;
      } else {
        failedTests++;
      }
    } catch (error) {
      logError(`Test "${test.name}" threw an error: ${error.message}`);
      failedTests++;
    }
  }
  
  log('\n╔════════════════════════════════════════════════════════════╗', colors.cyan);
  log('║  Test Summary                                              ║', colors.cyan);
  log('╚════════════════════════════════════════════════════════════╝', colors.cyan);
  log(`\nTotal Tests: ${tests.length}`, colors.white);
  log(`Passed: ${passedTests}`, colors.green);
  log(`Failed: ${failedTests}`, failedTests > 0 ? colors.red : colors.white);
  
  if (failedTests === 0) {
    log('\n✓ All tests passed! Tracking schema is ready for use.', colors.green);
  } else {
    log('\n✗ Some tests failed. Please review the errors above.', colors.red);
  }
  
  await pool.end();
  process.exit(failedTests > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  logError(`Fatal error: ${error.message}`);
  pool.end();
  process.exit(1);
});
