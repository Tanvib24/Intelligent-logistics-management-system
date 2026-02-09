const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: './.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'logistics_core1',
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres'
});

// Update passwords to meet 8-character minimum
const updates = [
  { email: 'maheenmeshram.2115@gmail.com', password: 'Admin@12345' },
  { email: 'jaiswalatharv5@gmail.com', password: 'Atharv@12345' },
  { email: 'tanvibandebuche@gmail.com', password: 'Tanvi@12345' },
  { email: 'varunmundhada555@gmail.com', password: 'Varun@12345' }
];

async function updatePasswords() {
  console.log('\n🔐 Updating Team Passwords\n');
  console.log('═'.repeat(60));
  
  for (const update of updates) {
    try {
      const hashedPassword = await bcrypt.hash(update.password, 10);
      
      const result = await pool.query(
        'UPDATE core.users SET password_hash = $1 WHERE email = $2 RETURNING email, name',
        [hashedPassword, update.email]
      );
      
      if (result.rows.length > 0) {
        console.log(`✅ Updated: ${result.rows[0].name} (${result.rows[0].email})`);
        console.log(`   New password: ${update.password}`);
      } else {
        console.log(`⚠️  User not found: ${update.email}`);
      }
    } catch (error) {
      console.error(`❌ Error updating ${update.email}:`, error.message);
    }
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('✨ Password update complete!\n');
  
  await pool.end();
}

updatePasswords();
