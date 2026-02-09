const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
});

async function checkUsers() {
  try {
    console.log('Checking users in database...\n');

    const result = await pool.query(`
      SELECT user_id, email, name, role
      FROM core.users
      WHERE role IN ('Admin', 'Super_Admin')
      ORDER BY role, email
      LIMIT 10
    `);

    if (result.rows.length === 0) {
      console.log('❌ No admin users found in database!');
      console.log('\nTo create an admin user, run:');
      console.log('  .\\create-admin-user.ps1');
    } else {
      console.log(`Found ${result.rows.length} admin user(s):\n`);
      result.rows.forEach((user, idx) => {
        console.log(`${idx + 1}. ${user.email}`);
        console.log(`   Name: ${user.name}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   ID: ${user.user_id}\n`);
      });
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkUsers();
