const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'logistics_core1',
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres'
});

async function cleanSlateForAlpha() {
  const client = await pool.connect();
  
  try {
    console.log('\n🧹 CLEAN SLATE FOR ALPHA TESTING\n');
    console.log('This will delete all sample data and keep only your account.\n');
    
    const yourEmail = 'maheenmeshram.skill02@gmail.com';
    
    // Get your MSME ID
    const yourUser = await client.query(
      'SELECT msme_id FROM core.users WHERE email = $1',
      [yourEmail]
    );
    const yourMsmeId = yourUser.rows[0]?.msme_id;
    
    console.log('📊 Counting current data...\n');
    
    // Count before deletion
    const counts = {
      users: await client.query('SELECT COUNT(*) FROM core.users'),
      msmes: await client.query('SELECT COUNT(*) FROM core.msmes'),
      shipments: await client.query('SELECT COUNT(*) FROM core.shipments'),
      shipmentItems: await client.query('SELECT COUNT(*) FROM core.shipment_items'),
      drivers: await client.query('SELECT COUNT(*) FROM core.drivers'),
      vehicles: await client.query('SELECT COUNT(*) FROM core.vehicles'),
      warehouses: await client.query('SELECT COUNT(*) FROM warehouse.warehouses'),
      auditLogs: await client.query('SELECT COUNT(*) FROM audit.audit_log')
    };
    
    console.log('BEFORE CLEANUP:');
    console.log(`  Users: ${counts.users.rows[0].count}`);
    console.log(`  MSMEs: ${counts.msmes.rows[0].count}`);
    console.log(`  Shipments: ${counts.shipments.rows[0].count}`);
    console.log(`  Shipment Items: ${counts.shipmentItems.rows[0].count}`);
    console.log(`  Drivers: ${counts.drivers.rows[0].count}`);
    console.log(`  Vehicles: ${counts.vehicles.rows[0].count}`);
    console.log(`  Warehouses: ${counts.warehouses.rows[0].count}`);
    console.log(`  Audit Logs: ${counts.auditLogs.rows[0].count}\n`);
    
    console.log('🗑️  Starting cleanup...\n');
    
    // Start transaction
    await client.query('BEGIN');
    
    // 1. Delete shipment items (has foreign key to shipments)
    const deletedItems = await client.query('DELETE FROM core.shipment_items RETURNING item_id');
    console.log(`✅ Deleted ${deletedItems.rowCount} shipment items`);
    
    // 2. Delete all shipments
    const deletedShipments = await client.query('DELETE FROM core.shipments RETURNING shipment_id');
    console.log(`✅ Deleted ${deletedShipments.rowCount} shipments`);
    
    // 3. Delete all warehouses
    const deletedWarehouses = await client.query('DELETE FROM warehouse.warehouses RETURNING warehouse_id');
    console.log(`✅ Deleted ${deletedWarehouses.rowCount} warehouses`);
    
    // 4. First, remove driver_id references from users (some users might be drivers)
    await client.query('UPDATE core.users SET driver_id = NULL WHERE driver_id IS NOT NULL');
    console.log(`✅ Cleared driver references from users`);
    
    // 5. Delete all drivers
    const deletedDrivers = await client.query('DELETE FROM core.drivers RETURNING driver_id');
    console.log(`✅ Deleted ${deletedDrivers.rowCount} drivers`);
    
    // 6. Delete all vehicles
    const deletedVehicles = await client.query('DELETE FROM core.vehicles RETURNING vehicle_id');
    console.log(`✅ Deleted ${deletedVehicles.rowCount} vehicles`);
    
    // 7. Delete all users except yours
    const deletedUsers = await client.query(
      'DELETE FROM core.users WHERE email != $1 RETURNING user_id, email',
      [yourEmail]
    );
    console.log(`✅ Deleted ${deletedUsers.rowCount} sample users (kept your account)`);
    
    // 8. Delete all MSMEs except yours (if you have one)
    let deletedMsmes;
    if (yourMsmeId) {
      deletedMsmes = await client.query(
        'DELETE FROM core.msmes WHERE msme_id != $1 RETURNING msme_id, name',
        [yourMsmeId]
      );
      console.log(`✅ Deleted ${deletedMsmes.rowCount} sample MSMEs (kept your MSME)`);
    } else {
      deletedMsmes = await client.query('DELETE FROM core.msmes RETURNING msme_id, name');
      console.log(`✅ Deleted ${deletedMsmes.rowCount} sample MSMEs`);
    }
    
    // 9. Clear audit log (optional - keeps database clean)
    const deletedAudit = await client.query('DELETE FROM audit.audit_log RETURNING audit_id');
    console.log(`✅ Deleted ${deletedAudit.rowCount} audit log entries`);
    
    // Commit transaction
    await client.query('COMMIT');
    
    console.log('\n✨ CLEANUP COMPLETE!\n');
    
    // Count after deletion
    const countsAfter = {
      users: await client.query('SELECT COUNT(*) FROM core.users'),
      msmes: await client.query('SELECT COUNT(*) FROM core.msmes'),
      shipments: await client.query('SELECT COUNT(*) FROM core.shipments'),
      drivers: await client.query('SELECT COUNT(*) FROM core.drivers'),
      vehicles: await client.query('SELECT COUNT(*) FROM core.vehicles'),
      warehouses: await client.query('SELECT COUNT(*) FROM warehouse.warehouses')
    };
    
    console.log('AFTER CLEANUP:');
    console.log(`  Users: ${countsAfter.users.rows[0].count} (your account)`);
    console.log(`  MSMEs: ${countsAfter.msmes.rows[0].count}${yourMsmeId ? ' (your MSME)' : ''}`);
    console.log(`  Shipments: ${countsAfter.shipments.rows[0].count}`);
    console.log(`  Drivers: ${countsAfter.drivers.rows[0].count}`);
    console.log(`  Vehicles: ${countsAfter.vehicles.rows[0].count}`);
    console.log(`  Warehouses: ${countsAfter.warehouses.rows[0].count}\n`);
    
    console.log('🎉 Database is now ready for alpha testing!\n');
    console.log('📝 Your account details:');
    console.log(`   Email: ${yourEmail}`);
    console.log(`   Role: Super_Admin`);
    if (yourMsmeId) {
      console.log(`   MSME ID: ${yourMsmeId}\n`);
    }
    
    console.log('Next steps:');
    console.log('1. Create accounts for your alpha testers');
    console.log('2. Send them credentials and onboarding guide');
    console.log('3. Monitor their usage and collect feedback\n');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error during cleanup:', error.message);
    console.error('Database has been rolled back to previous state.\n');
  } finally {
    client.release();
    await pool.end();
  }
}

cleanSlateForAlpha();
