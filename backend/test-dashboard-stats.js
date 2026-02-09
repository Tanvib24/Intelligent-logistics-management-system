const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function testDashboardStats() {
  try {
    console.log('Testing dashboard stats queries...\n');

    // Test shipment stats
    console.log('1. Shipment Stats:');
    const shipmentStats = await pool.query(`
      SELECT 
        COUNT(*) as total_shipments,
        COUNT(*) FILTER (WHERE delivery_status IN ('pending', 'in_transit')) as active_shipments,
        COUNT(*) FILTER (WHERE delivery_status = 'delivered' AND DATE(actual_eta) = CURRENT_DATE) as delivered_today,
        COUNT(*) FILTER (WHERE delivery_status = 'pending') as pending_shipments
      FROM core.shipments
    `);
    console.log(shipmentStats.rows[0]);

    // Test vehicle stats
    console.log('\n2. Vehicle Stats:');
    const vehicleStats = await pool.query(`
      SELECT 
        COUNT(*) as total_vehicles,
        COUNT(*) as available_vehicles
      FROM core.vehicles
    `);
    console.log(vehicleStats.rows[0]);

    // Test driver stats
    console.log('\n3. Driver Stats:');
    const driverStats = await pool.query(`
      SELECT 
        COUNT(*) as total_drivers,
        COUNT(*) as available_drivers
      FROM core.drivers
    `);
    console.log(driverStats.rows[0]);

    // Check delivery status values
    console.log('\n4. Delivery Status Distribution:');
    const statusDist = await pool.query(`
      SELECT delivery_status, COUNT(*) as count
      FROM core.shipments
      GROUP BY delivery_status
      ORDER BY count DESC
    `);
    console.log(statusDist.rows);

    // Check if there are any shipments at all
    console.log('\n5. Sample Shipments:');
    const sampleShipments = await pool.query(`
      SELECT shipment_id, delivery_status, actual_eta
      FROM core.shipments
      LIMIT 5
    `);
    console.log(sampleShipments.rows);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

testDashboardStats();
