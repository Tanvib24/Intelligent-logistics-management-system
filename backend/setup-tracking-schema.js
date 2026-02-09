/**
 * Setup Tracking Schema for Geofencing and Real-Time Vehicle Tracking
 * 
 * This script sets up the tracking schema with PostGIS support in PostgreSQL.
 * It creates tables for geofences, vehicle locations, geofence events, and
 * tracking sessions with spatial indexes.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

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

async function setupTrackingSchema() {
  log('\n╔════════════════════════════════════════════════════════════╗', colors.cyan);
  log('║  Tracking Schema Setup for Geofencing System              ║', colors.cyan);
  log('╚════════════════════════════════════════════════════════════╝', colors.cyan);
  
  try {
    // Step 1: Test database connection
    log('\n[Step 1/5] Testing database connection...', colors.cyan);
    await pool.query('SELECT NOW()');
    logSuccess('Database connection successful');
    
    // Step 2: Check PostGIS availability
    log('\n[Step 2/5] Checking PostGIS availability...', colors.cyan);
    const postgisCheck = await pool.query(`
      SELECT * FROM pg_available_extensions WHERE name = 'postgis'
    `);
    
    if (postgisCheck.rows.length === 0) {
      logError('PostGIS extension is not available');
      log('Please install PostGIS 3.x for PostgreSQL', colors.yellow);
      log('Download from: https://postgis.net/install/', colors.yellow);
      process.exit(1);
    }
    logSuccess('PostGIS extension is available');
    
    // Step 3: Check existing core schema
    log('\n[Step 3/5] Verifying existing core schema...', colors.cyan);
    const coreCheck = await pool.query(`
      SELECT COUNT(*) as count
      FROM information_schema.tables 
      WHERE table_schema = 'core' 
        AND table_name IN ('users', 'vehicles', 'shipments')
    `);
    
    if (parseInt(coreCheck.rows[0].count) < 3) {
      log('WARNING: Core schema may not be complete', colors.yellow);
      log('The tracking schema requires core.users, core.vehicles, and core.shipments tables', colors.yellow);
    } else {
      logSuccess('Core schema verified');
    }
    
    // Step 4: Execute tracking schema SQL
    log('\n[Step 4/5] Creating tracking schema...', colors.cyan);
    const sqlPath = path.join(__dirname, 'schema', 'tracking-schema.sql');
    
    if (!fs.existsSync(sqlPath)) {
      logError(`SQL file not found: ${sqlPath}`);
      process.exit(1);
    }
    
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Execute the entire SQL file at once
    logInfo('Executing tracking schema SQL...');
    
    try {
      await pool.query(sql);
    } catch (error) {
      // Ignore "already exists" errors
      if (!error.message.includes('already exists')) {
        logError(`SQL execution failed: ${error.message}`);
        throw error;
      }
    }
    
    logSuccess('Tracking schema created successfully');
    
    // Step 5: Verify schema creation
    log('\n[Step 5/5] Verifying schema creation...', colors.cyan);
    
    // Check tracking schema exists
    const schemaCheck = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name = 'tracking'
    `);
    
    if (schemaCheck.rows.length > 0) {
      logSuccess('Tracking schema exists');
    } else {
      logError('Tracking schema not found');
      process.exit(1);
    }
    
    // Check tables were created
    const tables = ['geofences', 'vehicle_locations', 'geofence_events', 'tracking_sessions'];
    for (const table of tables) {
      const tableCheck = await pool.query(`
        SELECT COUNT(*) as count
        FROM information_schema.tables 
        WHERE table_schema = 'tracking' 
          AND table_name = $1
      `, [table]);
      
      if (parseInt(tableCheck.rows[0].count) > 0) {
        logSuccess(`Table tracking.${table} exists`);
      } else {
        logError(`Table tracking.${table} not found`);
      }
    }
    
    // Check PostGIS extension is enabled
    const postgisVersion = await pool.query('SELECT PostGIS_Version()');
    logSuccess(`PostGIS enabled: ${postgisVersion.rows[0].postgis_version}`);
    
    // Check spatial indexes
    const spatialIndexes = await pool.query(`
      SELECT COUNT(*) as count
      FROM pg_indexes 
      WHERE schemaname = 'tracking' 
        AND indexdef LIKE '%GIST%'
    `);
    logSuccess(`${spatialIndexes.rows[0].count} spatial indexes created`);
    
    // Success summary
    log('\n╔════════════════════════════════════════════════════════════╗', colors.green);
    log('║  Tracking Schema Setup Complete!                          ║', colors.green);
    log('╚════════════════════════════════════════════════════════════╝', colors.green);
    
    log('\nCreated tables:', colors.cyan);
    log('  - tracking.geofences (virtual geographic boundaries)', colors.white);
    log('  - tracking.vehicle_locations (GPS coordinates with timestamps)', colors.white);
    log('  - tracking.geofence_events (entry/exit event records)', colors.white);
    log('  - tracking.tracking_sessions (continuous tracking periods)', colors.white);
    
    log('\nSpatial indexes created for optimal geospatial queries', colors.cyan);
    log('PostGIS extension enabled for geofence detection', colors.cyan);
    
    log('\nNext steps:', colors.yellow);
    log('  1. Run test-tracking-schema.js to verify the setup', colors.white);
    log('  2. Implement backend services (GeofenceService, TrackingService)', colors.white);
    log('  3. Create API endpoints for geofence and tracking operations', colors.white);
    log('  4. Set up WebSocket server for real-time updates', colors.white);
    log('  5. Implement frontend map component with Leaflet.js', colors.white);
    log('');
    
  } catch (error) {
    logError(`Setup failed: ${error.message}`);
    console.error(error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run setup
setupTrackingSchema();
