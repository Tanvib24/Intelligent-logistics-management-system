const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'logistics_core1',
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres'
});

async function checkUserAuth() {
  const client = await pool.connect();
  
  try {
    const email = 'maheenmeshram.skill02@gmail.com';
    
    console.log('\n🔍 Checking user authentication setup...\n');
    
    // Get user details
    const userResult = await client.query(
      `SELECT user_id, email, name, role, msme_id, is_active, created_at 
       FROM core.users 
       WHERE email = $1`,
      [email]
    );
    
    if (userResult.rows.length === 0) {
      console.log('❌ User not found!\n');
      return;
    }
    
    const user = userResult.rows[0];
    
    console.log('✅ User Found:');
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   MSME ID: ${user.msme_id || 'NULL'}`);
    console.log(`   Active: ${user.is_active}`);
    console.log(`   Created: ${user.created_at}\n`);
    
    // Check MSME
    if (user.msme_id) {
      const msmeResult = await client.query(
        'SELECT msme_id, name, city_type FROM core.msmes WHERE msme_id = $1',
        [user.msme_id]
      );
      
      if (msmeResult.rows.length > 0) {
        const msme = msmeResult.rows[0];
        console.log('✅ MSME Found:');
        console.log(`   MSME ID: ${msme.msme_id}`);
        console.log(`   Name: ${msme.name}`);
        console.log(`   City Type: ${msme.city_type}\n`);
      } else {
        console.log('❌ MSME not found! User has msme_id but MSME does not exist.\n');
      }
    } else {
      console.log('⚠️  User has no MSME ID linked!\n');
    }
    
    // Check data counts
    console.log('📊 Data Counts:');
    const counts = {
      warehouses: await client.query('SELECT COUNT(*) FROM warehouse.warehouses WHERE msme_id = $1', [user.msme_id]),
      vehicles: await client.query('SELECT COUNT(*) FROM core.vehicles WHERE msme_id = $1', [user.msme_id]),
      drivers: await client.query('SELECT COUNT(*) FROM core.drivers WHERE msme_id = $1', [user.msme_id]),
      shipments: await client.query('SELECT COUNT(*) FROM core.shipments WHERE seller_msme_id = $1 OR buyer_msme_id = $1', [user.msme_id])
    };
    
    console.log(`   Warehouses: ${counts.warehouses.rows[0].count}`);
    console.log(`   Vehicles: ${counts.vehicles.rows[0].count}`);
    console.log(`   Drivers: ${counts.drivers.rows[0].count}`);
    console.log(`   Shipments: ${counts.shipments.rows[0].count}\n`);
    
    // Check if user needs to re-login
    console.log('💡 Troubleshooting:');
    if (!user.is_active) {
      console.log('   ❌ User account is not active!');
    }
    if (!user.msme_id) {
      console.log('   ❌ User has no MSME linked!');
    }
    if (user.role !== 'Super_Admin' && user.role !== 'Admin') {
      console.log('   ⚠️  User role may have limited permissions');
    }
    
    console.log('\n📝 Recommendations:');
    console.log('   1. Log out and log back in to refresh your session');
    console.log('   2. Clear browser cache and cookies');
    console.log('   3. Check browser console for JWT token errors');
    console.log('   4. Verify API server is running on port 3000\n');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

checkUserAuth();
