/**
 * Check User MSME Association
 * 
 * This script checks if a user has an msmeId associated with their account
 * and optionally associates them with an MSME.
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432,
});

async function checkUserMsme(email) {
  try {
    // Get user details
    const userResult = await pool.query(
      'SELECT user_id, email, name, role, msme_id FROM core.users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      console.log(`❌ User not found: ${email}`);
      return;
    }

    const user = userResult.rows[0];
    console.log('\n📋 User Details:');
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   MSME ID: ${user.msme_id || '❌ NOT ASSOCIATED'}`);

    // Get all MSMEs
    const msmesResult = await pool.query(
      'SELECT msme_id, name FROM core.msmes ORDER BY name'
    );

    console.log('\n📦 Available MSMEs:');
    if (msmesResult.rows.length === 0) {
      console.log('   ❌ No MSMEs found in database');
    } else {
      msmesResult.rows.forEach((msme, index) => {
        console.log(`   ${index + 1}. ${msme.name} - ID: ${msme.msme_id}`);
      });
    }

    if (!user.msme_id && msmesResult.rows.length > 0) {
      console.log('\n💡 To associate this user with an MSME, run:');
      console.log(`   UPDATE core.users SET msme_id = '<msme_id>' WHERE user_id = '${user.user_id}';`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

async function associateUserWithMsme(email, msmeId) {
  try {
    // Verify MSME exists
    const msmeResult = await pool.query(
      'SELECT msme_id, name FROM core.msmes WHERE msme_id = $1',
      [msmeId]
    );

    if (msmeResult.rows.length === 0) {
      console.log(`❌ MSME not found: ${msmeId}`);
      return;
    }

    // Update user
    const updateResult = await pool.query(
      'UPDATE core.users SET msme_id = $1 WHERE email = $2 RETURNING user_id, email, name, msme_id',
      [msmeId, email]
    );

    if (updateResult.rows.length === 0) {
      console.log(`❌ User not found: ${email}`);
      return;
    }

    const user = updateResult.rows[0];
    const msme = msmeResult.rows[0];

    console.log('\n✅ User successfully associated with MSME!');
    console.log(`   User: ${user.name} (${user.email})`);
    console.log(`   MSME: ${msme.name}`);
    console.log(`   MSME ID: ${msme.msme_id}`);
    console.log('\n💡 User needs to log out and log back in for changes to take effect.');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('Usage:');
  console.log('  Check user MSME:     node check-user-msme.js <email>');
  console.log('  Associate with MSME: node check-user-msme.js <email> <msme_id>');
  console.log('\nExample:');
  console.log('  node check-user-msme.js admin@example.com');
  console.log('  node check-user-msme.js admin@example.com 123e4567-e89b-12d3-a456-426614174000');
  process.exit(1);
}

const email = args[0];
const msmeId = args[1];

if (msmeId) {
  associateUserWithMsme(email, msmeId);
} else {
  checkUserMsme(email);
}
