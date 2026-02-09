/**
 * List all users in the database
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432,
});

async function listUsers() {
  try {
    const result = await pool.query(
      `SELECT user_id, email, name, role, msme_id, created_at 
       FROM core.users 
       ORDER BY created_at DESC`
    );

    console.log('\n📋 Users in Database:\n');
    
    if (result.rows.length === 0) {
      console.log('   ❌ No users found');
    } else {
      result.rows.forEach((user, index) => {
        console.log(`${index + 1}. ${user.name} (${user.email})`);
        console.log(`   Role: ${user.role}`);
        console.log(`   MSME ID: ${user.msme_id || '❌ NOT ASSOCIATED'}`);
        console.log(`   Created: ${user.created_at}`);
        console.log('');
      });
    }

    // Also list MSMEs
    const msmesResult = await pool.query(
      'SELECT msme_id, name FROM core.msmes ORDER BY name'
    );

    console.log('\n📦 MSMEs in Database:\n');
    
    if (msmesResult.rows.length === 0) {
      console.log('   ❌ No MSMEs found');
    } else {
      msmesResult.rows.forEach((msme, index) => {
        console.log(`${index + 1}. ${msme.name}`);
        console.log(`   ID: ${msme.msme_id}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

listUsers();
