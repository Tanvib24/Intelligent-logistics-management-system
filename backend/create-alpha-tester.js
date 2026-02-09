const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: './api-server/.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'logistics_core1',
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres'
});

async function createAlphaTester(companyName, userName, userEmail, role, tempPassword = 'Alpha@123') {
  const client = await pool.connect();
  
  try {
    console.log(`\n🔧 Creating alpha tester account...\n`);
    
    // Check if user already exists
    const existingUser = await client.query(
      'SELECT email FROM core.users WHERE email = $1',
      [userEmail]
    );
    
    if (existingUser.rows.length > 0) {
      console.log(`❌ User with email ${userEmail} already exists!\n`);
      return;
    }
    
    await client.query('BEGIN');
    
    // 1. Create MSME company
    const msmeResult = await client.query(
      `INSERT INTO core.msmes (msme_id, name, city_type, created_at, updated_at) 
       VALUES (gen_random_uuid(), $1, 'urban', NOW(), NOW()) 
       RETURNING msme_id, name`,
      [companyName]
    );
    const msmeId = msmeResult.rows[0].msme_id;
    const msmeName = msmeResult.rows[0].name;
    
    console.log(`✅ Created MSME: ${msmeName}`);
    console.log(`   MSME ID: ${msmeId}`);
    
    // 2. Create user account
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    const userResult = await client.query(
      `INSERT INTO core.users (user_id, email, password_hash, name, role, msme_id, is_active, created_at, updated_at) 
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, true, NOW(), NOW())
       RETURNING user_id, email, name, role`,
      [userEmail, hashedPassword, userName, role, msmeId]
    );
    
    const user = userResult.rows[0];
    
    await client.query('COMMIT');
    
    console.log(`✅ Created User: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   User ID: ${user.user_id}\n`);
    
    console.log('📧 SEND THESE CREDENTIALS TO THE TESTER:\n');
    console.log('─'.repeat(50));
    console.log(`Company: ${msmeName}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Temporary Password: ${tempPassword}`);
    console.log(`Role: ${user.role}`);
    console.log(`\nLogin URL: http://localhost:5173`);
    console.log(`\n⚠️  Please change password after first login!`);
    console.log('─'.repeat(50));
    console.log('\n✨ Alpha tester account created successfully!\n');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error creating alpha tester:', error.message);
    console.error('Transaction rolled back.\n');
  } finally {
    client.release();
    await pool.end();
  }
}

// Get command line arguments
const args = process.argv.slice(2);

if (args.length < 4) {
  console.log('\n📝 Usage: node create-alpha-tester.js <company> <name> <email> <role> [password]\n');
  console.log('Roles:');
  console.log('  - MSME_Seller (can create shipments)');
  console.log('  - MSME_Buyer (can track orders)');
  console.log('  - Admin (full access)\n');
  console.log('Examples:');
  console.log('  node create-alpha-tester.js "ABC Manufacturing" "Rajesh Kumar" rajesh@abcmfg.com MSME_Seller');
  console.log('  node create-alpha-tester.js "XYZ Distributors" "Priya Sharma" priya@xyzdist.com MSME_Buyer Alpha@456\n');
  process.exit(1);
}

const [companyName, userName, userEmail, role, tempPassword] = args;

// Validate role
const validRoles = ['MSME_Seller', 'MSME_Buyer', 'Admin', 'Super_Admin'];
if (!validRoles.includes(role)) {
  console.log(`\n❌ Invalid role: ${role}`);
  console.log(`Valid roles: ${validRoles.join(', ')}\n`);
  process.exit(1);
}

createAlphaTester(companyName, userName, userEmail, role, tempPassword);
