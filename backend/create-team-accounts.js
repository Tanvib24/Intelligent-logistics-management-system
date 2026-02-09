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

// Team member accounts to create
const teamAccounts = [
  {
    email: 'maheenmeshram.skill02@gmail.com',
    password: 'Maheen@2115',
    name: 'Maheen Meshram',
    role: 'Super_Admin',
    company: 'Agarwal PLC', // Use existing MSME
    useExistingMsme: true,
    msmeId: 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5'
  },
  {
    email: 'maheenmeshram.2115@gmail.com',
    password: '12345',
    name: 'Maheen Meshram (Admin)',
    role: 'Admin',
    company: 'Agarwal PLC', // Use existing MSME
    useExistingMsme: true,
    msmeId: 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5'
  },
  {
    email: 'jaiswalatharv5@gmail.com',
    password: '12345',
    name: 'Atharv Jaiswal',
    role: 'MSME_Seller',
    company: 'Atharv Logistics Pvt Ltd'
  },
  {
    email: 'tanvibandebuche@gmail.com',
    password: '12345',
    name: 'Tanvi Bandebuche',
    role: 'MSME_Buyer',
    company: 'Tanvi Distributors'
  },
  {
    email: 'varunmundhada555@gmail.com',
    password: '12345',
    name: 'Varun Mundhada',
    role: 'Driver',
    company: 'Varun Transport Services'
  }
];

async function createTeamAccount(account) {
  const client = await pool.connect();
  
  try {
    // Check if user already exists
    const existingUser = await client.query(
      'SELECT email, role FROM core.users WHERE email = $1',
      [account.email]
    );
    
    if (existingUser.rows.length > 0) {
      console.log(`⚠️  User ${account.email} already exists (${existingUser.rows[0].role})`);
      return { success: false, reason: 'exists' };
    }
    
    await client.query('BEGIN');
    
    let msmeId;
    let msmeName;
    
    // Use existing MSME or create new one
    if (account.useExistingMsme) {
      msmeId = account.msmeId;
      msmeName = account.company;
      console.log(`   Using existing MSME: ${msmeName} (${msmeId})`);
    } else {
      // Create new MSME
      const msmeResult = await client.query(
        `INSERT INTO core.msmes (msme_id, name, city_type, created_at, updated_at) 
         VALUES (gen_random_uuid(), $1, 'urban', NOW(), NOW()) 
         RETURNING msme_id, name`,
        [account.company]
      );
      msmeId = msmeResult.rows[0].msme_id;
      msmeName = msmeResult.rows[0].name;
      console.log(`   Created MSME: ${msmeName} (${msmeId})`);
    }
    
    // Create user account
    const hashedPassword = await bcrypt.hash(account.password, 10);
    const userResult = await client.query(
      `INSERT INTO core.users (user_id, email, password_hash, name, role, msme_id, is_active, created_at, updated_at) 
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, true, NOW(), NOW())
       RETURNING user_id, email, name, role`,
      [account.email, hashedPassword, account.name, account.role, msmeId]
    );
    
    const user = userResult.rows[0];
    
    await client.query('COMMIT');
    
    console.log(`   ✅ Created: ${user.name} (${user.role})`);
    
    return { 
      success: true, 
      user: {
        ...user,
        msmeId,
        msmeName,
        password: account.password
      }
    };
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`   ❌ Error: ${error.message}`);
    return { success: false, reason: error.message };
  } finally {
    client.release();
  }
}

async function createAllTeamAccounts() {
  console.log('\n🚀 Creating Team Member Accounts\n');
  console.log('═'.repeat(60));
  
  const results = [];
  
  for (const account of teamAccounts) {
    console.log(`\n📝 Processing: ${account.name} (${account.email})`);
    const result = await createTeamAccount(account);
    results.push({ account, result });
  }
  
  // Summary
  console.log('\n\n' + '═'.repeat(60));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(60));
  
  const successful = results.filter(r => r.result.success);
  const failed = results.filter(r => !r.result.success);
  
  console.log(`\n✅ Successfully created: ${successful.length}`);
  console.log(`❌ Failed/Skipped: ${failed.length}\n`);
  
  if (successful.length > 0) {
    console.log('═'.repeat(60));
    console.log('🔑 TEAM MEMBER CREDENTIALS');
    console.log('═'.repeat(60));
    
    successful.forEach(({ account, result }) => {
      console.log(`\n${account.name} (${account.role})`);
      console.log('─'.repeat(60));
      console.log(`Email:    ${account.email}`);
      console.log(`Password: ${account.password}`);
      console.log(`Company:  ${result.user.msmeName}`);
      console.log(`MSME ID:  ${result.user.msmeId}`);
    });
    
    console.log('\n' + '═'.repeat(60));
    console.log('📧 SHARE WITH TEAM MEMBERS');
    console.log('═'.repeat(60));
    console.log('\nLogin URL: http://localhost:5173');
    console.log('\n⚠️  Remind team members to change passwords after first login!');
  }
  
  if (failed.length > 0) {
    console.log('\n' + '═'.repeat(60));
    console.log('⚠️  FAILED/SKIPPED ACCOUNTS');
    console.log('═'.repeat(60));
    
    failed.forEach(({ account, result }) => {
      console.log(`\n${account.name}: ${result.reason}`);
    });
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('✨ Team account creation complete!\n');
  
  await pool.end();
}

// Run the script
createAllTeamAccounts().catch(error => {
  console.error('\n❌ Fatal error:', error);
  pool.end();
  process.exit(1);
});
