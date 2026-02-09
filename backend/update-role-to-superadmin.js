const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'logistics_core1',
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres'
});

async function updateRoleToSuperAdmin() {
  const client = await pool.connect();
  
  try {
    const email = 'maheenmeshram.skill02@gmail.com';
    
    console.log(`\n🔄 Updating role for ${email}...\n`);
    
    // Update the role to Super_Admin
    const result = await client.query(
      `UPDATE core.users 
       SET role = 'Super_Admin', 
           updated_at = CURRENT_TIMESTAMP 
       WHERE email = $1 
       RETURNING user_id, name, email, role, updated_at`,
      [email]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ User not found!');
      return;
    }
    
    const user = result.rows[0];
    console.log('✅ Role updated successfully!\n');
    console.log('📋 Updated User Details:');
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Updated: ${user.updated_at}\n`);
    
  } catch (error) {
    console.error('❌ Error updating role:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

updateRoleToSuperAdmin();
