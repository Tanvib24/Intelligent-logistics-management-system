const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function testDashboardFixed() {
  try {
    console.log('Testing FINAL dashboard stats queries...\n');

    // Test shipment stats with better logic
    console.log('Shipment Stats (Final):');
    const shipmentStats = await pool.query(`
      SELECT 
        COUNT(*) as total_shipments,
        COUNT(*) FILTER (WHERE delivery_status NOT IN ('DELIVERED', 'CANCELLED')) as active_shipments,
        COUNT(*) FILTER (WHERE delivery_status = 'DELIVERED' AND DATE(actual_eta) = CURRENT_DATE) as delivered_today,
        COUNT(*) FILTER (WHERE delivery_status IN ('PENDING', 'DELAYED')) as pending_shipments
      FROM core.shipments
    `);
    console.log(shipmentStats.rows[0]);

    console.log('\n✅ Fixed! Now showing:');
    console.log(`  - Total: ${shipmentStats.rows[0].total_shipments}`);
    console.log(`  - Active (not delivered/cancelled): ${shipmentStats.rows[0].active_shipments}`);
    console.log(`  - Delivered Today: ${shipmentStats.rows[0].delivered_today}`);
    console.log(`  - Pending/Delayed: ${shipmentStats.rows[0].pending_shipments}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

testDashboardFixed();
