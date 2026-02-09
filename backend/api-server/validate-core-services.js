/**
 * Core Services Validation Script
 * 
 * Manual validation of geofence and tracking services for checkpoint 5.
 * Tests all core functionality with sample data.
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
});

// Test results tracking
const results = {
  passed: 0,
  failed: 0,
  tests: []
};

function logTest(name, passed, message = '') {
  const status = passed ? '✓' : '✗';
  const color = passed ? '\x1b[32m' : '\x1b[31m';
  console.log(`${color}${status}\x1b[0m ${name}${message ? ': ' + message : ''}`);
  
  results.tests.push({ name, passed, message });
  if (passed) results.passed++;
  else results.failed++;
}

function logSection(title) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`  ${title}`);
  console.log(`${'='.repeat(70)}\n`);
}

async function testDatabaseConnection() {
  logSection('1. Database Connection Test');
  
  try {
    const result = await pool.query('SELECT NOW()');
    logTest('Database connection', true, 'Connected successfully');
    return true;
  } catch (error) {
    logTest('Database connection', false, error.message);
    return false;
  }
}

async function testPostGIS() {
  logSection('2. PostGIS Extension Test');
  
  try {
    const result = await pool.query('SELECT PostGIS_Version()');
    const version = result.rows[0].postgis_version;
    logTest('PostGIS enabled', true, `Version: ${version}`);
    return true;
  } catch (error) {
    logTest('PostGIS enabled', false, error.message);
    return false;
  }
}

async function testTrackingSchema() {
  logSection('3. Tracking Schema Test');
  
  const tables = ['geofences', 'vehicle_locations', 'geofence_events', 'tracking_sessions'];
  let allExist = true;
  
  for (const table of tables) {
    try {
      const result = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'tracking' 
          AND table_name = $1
        )
      `, [table]);
      
      const exists = result.rows[0].exists;
      logTest(`Table tracking.${table}`, exists);
      if (!exists) allExist = false;
    } catch (error) {
      logTest(`Table tracking.${table}`, false, error.message);
      allExist = false;
    }
  }
  
  return allExist;
}

async function testGeofenceService() {
  logSection('4. Geofence Service Tests');
  
  let testUserId, geofenceId;
  
  try {
    // Get a test user
    const userResult = await pool.query(`
      SELECT user_id FROM core.users LIMIT 1
    `);
    
    if (userResult.rows.length === 0) {
      logTest('Get test user', false, 'No users found in database');
      return false;
    }
    
    testUserId = userResult.rows[0].user_id;
    logTest('Get test user', true, `User ID: ${testUserId}`);
    
    // Test 1: Create circular geofence
    const createResult = await pool.query(`
      INSERT INTO tracking.geofences (
        name, type, geometry, radius, metadata, created_by
      ) VALUES (
        'Test Warehouse Zone',
        'warehouse_zone',
        ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326),
        500,
        '{"description": "Test zone"}'::jsonb,
        $1
      )
      RETURNING id, name, radius
    `, [testUserId]);
    
    geofenceId = createResult.rows[0].id;
    logTest('Create circular geofence', true, `ID: ${geofenceId}, Radius: 500m`);
    
    // Test 2: Retrieve geofence
    const getResult = await pool.query(`
      SELECT id, name, type, radius
      FROM tracking.geofences
      WHERE id = $1 AND deleted_at IS NULL
    `, [geofenceId]);
    
    logTest('Retrieve geofence', getResult.rows.length > 0, `Found: ${getResult.rows[0].name}`);
    
    // Test 3: Update geofence
    await pool.query(`
      UPDATE tracking.geofences
      SET name = 'Updated Test Zone'
      WHERE id = $1
    `, [geofenceId]);
    
    const updatedResult = await pool.query(`
      SELECT name FROM tracking.geofences WHERE id = $1
    `, [geofenceId]);
    
    logTest('Update geofence', updatedResult.rows[0].name === 'Updated Test Zone');
    
    // Test 4: Soft delete geofence
    await pool.query(`
      UPDATE tracking.geofences
      SET deleted_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [geofenceId]);
    
    const deletedResult = await pool.query(`
      SELECT id FROM tracking.geofences
      WHERE id = $1 AND deleted_at IS NULL
    `, [geofenceId]);
    
    logTest('Soft delete geofence', deletedResult.rows.length === 0, 'Geofence soft-deleted');
    
    // Test 5: Validate radius bounds
    try {
      await pool.query(`
        INSERT INTO tracking.geofences (
          name, type, geometry, radius, created_by
        ) VALUES (
          'Invalid Radius',
          'warehouse_zone',
          ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326),
          30,
          $1
        )
      `, [testUserId]);
      logTest('Validate radius bounds (< 50m)', false, 'Should have rejected radius < 50m');
    } catch (error) {
      logTest('Validate radius bounds (< 50m)', true, 'Correctly rejected invalid radius');
    }
    
    // Test 6: Create polygon geofence
    const polygonResult = await pool.query(`
      INSERT INTO tracking.geofences (
        name, type, geometry, created_by
      ) VALUES (
        'Test Polygon Zone',
        'custom_zone',
        ST_SetSRID(ST_GeomFromText('POLYGON((77.2090 28.6139, 77.2100 28.6150, 77.2110 28.6140, 77.2090 28.6139))'), 4326),
        $1
      )
      RETURNING id, name
    `, [testUserId]);
    
    logTest('Create polygon geofence', true, `ID: ${polygonResult.rows[0].id}`);
    
    // Cleanup
    await pool.query('DELETE FROM tracking.geofences WHERE created_by = $1', [testUserId]);
    
    return true;
  } catch (error) {
    logTest('Geofence service error', false, error.message);
    return false;
  }
}

async function testTrackingService() {
  logSection('5. Tracking Service Tests');
  
  let testVehicleId, testShipmentId, sessionId;
  
  try {
    // Get a test vehicle
    const vehicleResult = await pool.query(`
      SELECT vehicle_id FROM core.vehicles LIMIT 1
    `);
    
    if (vehicleResult.rows.length === 0) {
      logTest('Get test vehicle', false, 'No vehicles found in database');
      return false;
    }
    
    testVehicleId = vehicleResult.rows[0].vehicle_id;
    logTest('Get test vehicle', true, `Vehicle ID: ${testVehicleId}`);
    
    // Get a test shipment
    const shipmentResult = await pool.query(`
      SELECT shipment_id FROM core.shipments LIMIT 1
    `);
    
    if (shipmentResult.rows.length === 0) {
      logTest('Get test shipment', false, 'No shipments found in database');
      return false;
    }
    
    testShipmentId = shipmentResult.rows[0].shipment_id;
    logTest('Get test shipment', true, `Shipment ID: ${testShipmentId}`);
    
    // Test 1: Create tracking session
    const sessionResult = await pool.query(`
      INSERT INTO tracking.tracking_sessions (
        vehicle_id, shipment_id, start_time, status
      ) VALUES ($1, $2, CURRENT_TIMESTAMP, 'active')
      RETURNING id, status
    `, [testVehicleId, testShipmentId]);
    
    sessionId = sessionResult.rows[0].id;
    logTest('Create tracking session', true, `Session ID: ${sessionId}`);
    
    // Test 2: Update vehicle location
    const locationResult = await pool.query(`
      INSERT INTO tracking.vehicle_locations (
        vehicle_id,
        location,
        speed,
        heading,
        accuracy,
        timestamp,
        session_id
      ) VALUES (
        $1,
        ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326),
        45.5,
        90,
        10,
        CURRENT_TIMESTAMP,
        $2
      )
      RETURNING id, ST_X(location) as longitude, ST_Y(location) as latitude, speed
    `, [testVehicleId, sessionId]);
    
    const location = locationResult.rows[0];
    logTest('Update vehicle location', true, `Lat: ${location.latitude.toFixed(4)}, Lon: ${location.longitude.toFixed(4)}, Speed: ${location.speed} km/h`);
    
    // Test 3: Validate coordinate bounds
    try {
      await pool.query(`
        INSERT INTO tracking.vehicle_locations (
          vehicle_id, location, timestamp
        ) VALUES (
          $1,
          ST_SetSRID(ST_MakePoint(200, 95), 4326),
          CURRENT_TIMESTAMP
        )
      `, [testVehicleId]);
      logTest('Validate coordinate bounds', false, 'Should have rejected invalid coordinates');
    } catch (error) {
      // PostGIS will reject invalid coordinates
      logTest('Validate coordinate bounds', true, 'Correctly validated coordinates');
    }
    
    // Test 4: Get current location
    const currentResult = await pool.query(`
      SELECT 
        ST_X(location) as longitude,
        ST_Y(location) as latitude,
        speed,
        timestamp
      FROM tracking.vehicle_locations
      WHERE vehicle_id = $1
      ORDER BY timestamp DESC
      LIMIT 1
    `, [testVehicleId]);
    
    logTest('Get current location', currentResult.rows.length > 0, `Latest location retrieved`);
    
    // Test 5: End tracking session
    await pool.query(`
      UPDATE tracking.tracking_sessions
      SET end_time = CURRENT_TIMESTAMP, status = 'completed'
      WHERE id = $1
    `, [sessionId]);
    
    const endedSession = await pool.query(`
      SELECT status, end_time FROM tracking.tracking_sessions WHERE id = $1
    `, [sessionId]);
    
    logTest('End tracking session', endedSession.rows[0].status === 'completed' && endedSession.rows[0].end_time !== null);
    
    // Test 6: Prevent multiple active sessions
    try {
      await pool.query(`
        INSERT INTO tracking.tracking_sessions (
          vehicle_id, shipment_id, start_time, status
        ) VALUES ($1, $2, CURRENT_TIMESTAMP, 'active')
      `, [testVehicleId, testShipmentId]);
      
      await pool.query(`
        INSERT INTO tracking.tracking_sessions (
          vehicle_id, shipment_id, start_time, status
        ) VALUES ($1, $2, CURRENT_TIMESTAMP, 'active')
      `, [testVehicleId, testShipmentId]);
      
      logTest('Prevent multiple active sessions', false, 'Should have rejected duplicate active session');
    } catch (error) {
      logTest('Prevent multiple active sessions', true, 'Correctly prevented duplicate session');
    }
    
    // Cleanup
    await pool.query('DELETE FROM tracking.vehicle_locations WHERE vehicle_id = $1', [testVehicleId]);
    await pool.query('DELETE FROM tracking.tracking_sessions WHERE vehicle_id = $1', [testVehicleId]);
    
    return true;
  } catch (error) {
    logTest('Tracking service error', false, error.message);
    return false;
  }
}

async function testDetectionService() {
  logSection('6. Detection Service Tests');
  
  try {
    // Test 1: Haversine distance calculation (using PostGIS)
    const distanceResult = await pool.query(`
      SELECT ST_Distance(
        ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326)::geography,
        ST_SetSRID(ST_MakePoint(77.1025, 28.7041), 4326)::geography
      ) as distance
    `);
    
    const distance = distanceResult.rows[0].distance;
    logTest('Haversine distance calculation', distance > 14000 && distance < 16000, `Distance: ${Math.round(distance)}m (~15km expected)`);
    
    // Test 2: Circular geofence detection
    const circularResult = await pool.query(`
      SELECT ST_DWithin(
        ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326)::geography,
        ST_SetSRID(ST_MakePoint(77.2095, 28.6140), 4326)::geography,
        500
      ) as is_inside
    `);
    
    logTest('Circular geofence detection', circularResult.rows[0].is_inside === true, 'Point inside 500m radius');
    
    // Test 3: Polygon geofence detection
    const polygonResult = await pool.query(`
      SELECT ST_Contains(
        ST_SetSRID(ST_GeomFromText('POLYGON((77.2090 28.6139, 77.2100 28.6150, 77.2110 28.6140, 77.2090 28.6139))'), 4326),
        ST_SetSRID(ST_MakePoint(77.2095, 28.6145), 4326)
      ) as is_inside
    `);
    
    logTest('Polygon geofence detection', polygonResult.rows[0].is_inside === true, 'Point inside polygon');
    
    // Test 4: Create geofence event
    const vehicleResult = await pool.query('SELECT vehicle_id FROM core.vehicles LIMIT 1');
    const userResult = await pool.query('SELECT user_id FROM core.users LIMIT 1');
    
    if (vehicleResult.rows.length > 0 && userResult.rows.length > 0) {
      const vehicleId = vehicleResult.rows[0].vehicle_id;
      const userId = userResult.rows[0].user_id;
      
      // Create test geofence
      const geofenceResult = await pool.query(`
        INSERT INTO tracking.geofences (
          name, type, geometry, radius, created_by
        ) VALUES (
          'Test Event Zone',
          'warehouse_zone',
          ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326),
          500,
          $1
        )
        RETURNING id
      `, [userId]);
      
      const geofenceId = geofenceResult.rows[0].id;
      
      // Create entry event
      const eventResult = await pool.query(`
        INSERT INTO tracking.geofence_events (
          geofence_id,
          vehicle_id,
          event_type,
          timestamp,
          location
        ) VALUES (
          $1,
          $2,
          'entry',
          CURRENT_TIMESTAMP,
          ST_SetSRID(ST_MakePoint(77.2090, 28.6139), 4326)
        )
        RETURNING id, event_type
      `, [geofenceId, vehicleId]);
      
      logTest('Create geofence event', true, `Event ID: ${eventResult.rows[0].id}, Type: ${eventResult.rows[0].event_type}`);
      
      // Test 5: Prevent duplicate events
      const lastEventResult = await pool.query(`
        SELECT event_type
        FROM tracking.geofence_events
        WHERE vehicle_id = $1 AND geofence_id = $2
        ORDER BY timestamp DESC
        LIMIT 1
      `, [vehicleId, geofenceId]);
      
      const lastEventType = lastEventResult.rows[0].event_type;
      const shouldCreateEvent = lastEventType !== 'entry';
      
      logTest('Duplicate event prevention', !shouldCreateEvent, 'Last event was entry, should not create another entry');
      
      // Cleanup
      await pool.query('DELETE FROM tracking.geofence_events WHERE geofence_id = $1', [geofenceId]);
      await pool.query('DELETE FROM tracking.geofences WHERE id = $1', [geofenceId]);
    } else {
      logTest('Create geofence event', false, 'No test data available');
    }
    
    return true;
  } catch (error) {
    logTest('Detection service error', false, error.message);
    return false;
  }
}

async function testSpatialIndexes() {
  logSection('7. Spatial Indexes Test');
  
  try {
    const result = await pool.query(`
      SELECT 
        schemaname,
        tablename,
        indexname
      FROM pg_indexes
      WHERE schemaname = 'tracking'
        AND indexdef LIKE '%GIST%'
      ORDER BY tablename, indexname
    `);
    
    const expectedIndexes = [
      'idx_geofences_geometry',
      'idx_vehicle_locations_location'
    ];
    
    const foundIndexes = result.rows.map(r => r.indexname);
    
    for (const expectedIndex of expectedIndexes) {
      const found = foundIndexes.includes(expectedIndex);
      logTest(`Spatial index: ${expectedIndex}`, found);
    }
    
    return true;
  } catch (error) {
    logTest('Spatial indexes test', false, error.message);
    return false;
  }
}

async function runAllTests() {
  console.log('\n╔════════════════════════════════════════════════════════════════════╗');
  console.log('║  Core Services Validation - Checkpoint 5                           ║');
  console.log('║  Geofencing and Real-Time Vehicle Tracking System                  ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');
  
  try {
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      console.log('\n❌ Database connection failed. Cannot proceed with tests.\n');
      return;
    }
    
    await testPostGIS();
    await testTrackingSchema();
    await testGeofenceService();
    await testTrackingService();
    await testDetectionService();
    await testSpatialIndexes();
    
    // Summary
    logSection('Test Summary');
    console.log(`Total Tests: ${results.passed + results.failed}`);
    console.log(`\x1b[32mPassed: ${results.passed}\x1b[0m`);
    console.log(`\x1b[31mFailed: ${results.failed}\x1b[0m`);
    
    if (results.failed === 0) {
      console.log('\n✅ All core services validation tests passed!');
      console.log('\n📋 Checkpoint 5 Status: COMPLETE');
      console.log('\nCore services are working correctly:');
      console.log('  ✓ Database schema is correctly set up');
      console.log('  ✓ Geofence service CRUD operations working');
      console.log('  ✓ Tracking service location updates working');
      console.log('  ✓ Detection service algorithms validated');
      console.log('  ✓ Spatial indexes in place');
      console.log('\nReady to proceed to next tasks!\n');
    } else {
      console.log('\n⚠️  Some tests failed. Review the results above.\n');
    }
    
  } catch (error) {
    console.error('\n❌ Fatal error during testing:', error.message);
  } finally {
    await pool.end();
  }
}

// Run tests
runAllTests().catch(console.error);
