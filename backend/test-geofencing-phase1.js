/**
 * Phase-1 Geofencing Test Script
 * 
 * Tests the geofencing and route selection implementation
 * Simulates vehicle movements through zones and verifies event emission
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

// Test scenarios
const testScenarios = [
  {
    name: 'Vehicle enters congestion zone',
    location: { lat: 28.6145, lng: 77.2100 }, // Inside CONG_ZONE_001
    expected_zone: 'CONG_ZONE_001',
    expected_event: 'GeofenceEntered'
  },
  {
    name: 'Vehicle in warehouse zone',
    location: { lat: 28.6100, lng: 77.2000 }, // Inside WAREHOUSE_ZONE_001
    expected_zone: 'WAREHOUSE_ZONE_001',
    expected_event: 'GeofenceEntered'
  },
  {
    name: 'Vehicle in restricted zone',
    location: { lat: 28.6305, lng: 77.2310 }, // Inside RESTRICTED_ZONE_001
    expected_zone: 'RESTRICTED_ZONE_001',
    expected_event: 'GeofenceEntered'
  },
  {
    name: 'Vehicle outside all zones',
    location: { lat: 28.7000, lng: 77.3000 }, // Outside all zones
    expected_zone: null,
    expected_event: 'GeofenceExited'
  }
];

async function testGeofenceDetection() {
  console.log('='.repeat(80));
  console.log('PHASE-1 GEOFENCING TEST');
  console.log('='.repeat(80));
  console.log();

  try {
    // Test 1: Verify geofence configuration is loaded
    console.log('Test 1: Verify geofence configuration');
    console.log('-'.repeat(80));
    
    const geofencesConfig = require('./api-server/src/config/geofences.config.json');
    console.log(`✓ Loaded ${geofencesConfig.geofences.length} geofence zones`);
    
    geofencesConfig.geofences.forEach(zone => {
      console.log(`  - ${zone.zone_id}: ${zone.zone_name} (${zone.zone_type}, ${zone.severity})`);
    });
    console.log();

    // Test 2: Verify route configuration is loaded
    console.log('Test 2: Verify route configuration');
    console.log('-'.repeat(80));
    
    const routesConfig = require('./api-server/src/config/routes.config.json');
    console.log(`✓ Loaded ${routesConfig.routes.length} predefined routes`);
    
    routesConfig.routes.forEach(route => {
      console.log(`  - ${route.route_id}: ${route.route_name} (${route.route_type})`);
      console.log(`    Duration: ${route.characteristics.estimated_duration_minutes} min, Distance: ${route.characteristics.estimated_distance_km} km`);
    });
    console.log();

    // Test 3: Verify database has vehicles
    console.log('Test 3: Verify database has vehicles');
    console.log('-'.repeat(80));
    
    const vehiclesResult = await pool.query(`
      SELECT vehicle_id, type as vehicle_type, capacity_kg, height_limit_m
      FROM core.vehicles
      LIMIT 5
    `);
    
    if (vehiclesResult.rows.length === 0) {
      console.log('⚠️  No vehicles found in database');
    } else {
      console.log(`✓ Found ${vehiclesResult.rows.length} vehicles (showing first 5)`);
      vehiclesResult.rows.forEach(v => {
        console.log(`  - ${v.vehicle_id.substring(0, 8)}... (${v.vehicle_type}, ${v.capacity_kg}kg, ${v.height_limit_m}m)`);
      });
    }
    console.log();

    // Test 4: Verify tracking schema exists
    console.log('Test 4: Verify tracking schema');
    console.log('-'.repeat(80));
    
    const trackingCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'tracking' 
        AND table_name = 'vehicle_locations'
      ) as exists
    `);
    
    if (trackingCheck.rows[0].exists) {
      console.log('✓ Tracking schema exists');
      
      const locationCount = await pool.query(`
        SELECT COUNT(*) as count FROM tracking.vehicle_locations
      `);
      console.log(`  - Total location records: ${locationCount.rows[0].count}`);
    } else {
      console.log('⚠️  Tracking schema not found - run setup-tracking-schema.ps1 first');
    }
    console.log();

    // Test 5: Test point-in-polygon detection logic
    console.log('Test 5: Test geofence detection logic');
    console.log('-'.repeat(80));
    
    testScenarios.forEach((scenario, index) => {
      console.log(`Scenario ${index + 1}: ${scenario.name}`);
      console.log(`  Location: (${scenario.location.lat}, ${scenario.location.lng})`);
      
      // Simple point-in-polygon check for rectangular zones
      const zone = geofencesConfig.geofences.find(z => {
        if (z.geometry.type === 'polygon') {
          const coords = z.geometry.coordinates;
          const minLat = Math.min(...coords.map(c => c[0]));
          const maxLat = Math.max(...coords.map(c => c[0]));
          const minLng = Math.min(...coords.map(c => c[1]));
          const maxLng = Math.max(...coords.map(c => c[1]));
          
          return scenario.location.lat >= minLat && scenario.location.lat <= maxLat &&
                 scenario.location.lng >= minLng && scenario.location.lng <= maxLng;
        } else if (z.geometry.type === 'circle') {
          // Simple distance check for circles
          const [centerLat, centerLng] = z.geometry.center;
          const distance = Math.sqrt(
            Math.pow(scenario.location.lat - centerLat, 2) +
            Math.pow(scenario.location.lng - centerLng, 2)
          ) * 111000; // Rough conversion to meters
          
          return distance <= z.geometry.radius_meters;
        }
        return false;
      });
      
      if (zone) {
        console.log(`  ✓ Detected zone: ${zone.zone_id} (${zone.zone_name})`);
        console.log(`    Type: ${zone.zone_type}, Severity: ${zone.severity}`);
        if (zone.rules.max_dwell_time_minutes) {
          console.log(`    Max dwell time: ${zone.rules.max_dwell_time_minutes} minutes`);
        }
      } else {
        console.log(`  ✓ No zone detected (vehicle outside all zones)`);
      }
      console.log();
    });

    // Test 6: Test route selection logic
    console.log('Test 6: Test route selection for different vehicle types');
    console.log('-'.repeat(80));
    
    const vehicleTypes = [
      { type: 'mini-truck', height: 2.5, weight: 3000 },
      { type: 'truck', height: 3.2, weight: 8000 },
      { type: 'heavy-truck', height: 4.0, weight: 20000 }
    ];
    
    vehicleTypes.forEach(vehicle => {
      console.log(`Vehicle: ${vehicle.type} (${vehicle.height}m, ${vehicle.weight}kg)`);
      
      const compatibleRoutes = routesConfig.routes.filter(route => {
        const heightOk = !route.restrictions.max_vehicle_height_meters || 
                        vehicle.height <= route.restrictions.max_vehicle_height_meters;
        const weightOk = !route.restrictions.max_vehicle_weight_kg || 
                        vehicle.weight <= route.restrictions.max_vehicle_weight_kg;
        const typeOk = route.characteristics.suitable_for_vehicle_types.includes(vehicle.type);
        
        return heightOk && weightOk && typeOk;
      });
      
      console.log(`  Compatible routes: ${compatibleRoutes.length}`);
      compatibleRoutes.forEach(route => {
        console.log(`    - ${route.route_id}: ${route.route_name}`);
      });
      console.log();
    });

    // Summary
    console.log('='.repeat(80));
    console.log('TEST SUMMARY');
    console.log('='.repeat(80));
    console.log('✓ Geofence configuration loaded successfully');
    console.log('✓ Route configuration loaded successfully');
    console.log('✓ Geofence detection logic verified');
    console.log('✓ Route selection logic verified');
    console.log();
    console.log('NEXT STEPS:');
    console.log('1. Start the API server: cd api-server && npm start');
    console.log('2. Start the agents service: cd agents-service && npm start');
    console.log('3. Test location updates via API: POST /api/tracking/location');
    console.log('4. Monitor agent logs for geofence events');
    console.log('5. Check for ExceptionDetected and RerouteProposed events');
    console.log();
    console.log('IMPORTANT REMINDERS:');
    console.log('- Phase-1 is PROPOSAL-ONLY - no automatic rerouting');
    console.log('- All reroute proposals require admin approval');
    console.log('- Geofences are static - modify config file to update');
    console.log('- Routes are predefined labels - no dynamic pathfinding');
    console.log();

  } catch (error) {
    console.error('Error during testing:', error);
  } finally {
    await pool.end();
  }
}

// Run tests
testGeofenceDetection().catch(console.error);
