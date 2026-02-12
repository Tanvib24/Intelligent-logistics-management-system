const { createClient } = require('@supabase/supabase-js');
const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

// Initialize Supabase Admin Client
const supabaseUrl = process.env.SUPABASE_URL || 'https://hrawioxahfinjocdyelg.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('\n❌ Error: SUPABASE_SERVICE_ROLE_KEY not found in .env file');
  console.log('\nPlease add your Supabase Service Role Key to api-server/.env:');
  console.log('SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here\n');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Database pool using DIRECT connection (port 5432)
const pool = new Pool({
  host: process.env.DATABASE_HOST.replace('.pooler', ''), // Remove .pooler from hostname
  port: 5432, // Use direct connection port
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false } // Required for Supabase direct connections
});

/**
 * Create a user with Supabase Auth + core.users profile
 * @param {Object} userData - User data
 * @param {string} userData.email - User email
 * @param {string} userData.password - User password
 * @param {string} userData.name - User full name
 * @param {string} userData.role - User role (Driver, Admin, Super_Admin, MSME_Seller, MSME_Buyer)
 * @param {string} [userData.company] - Company/MSME name (optional, will create if not exists)
 * @param {string} [userData.msmeId] - Existing MSME ID (optional)
 */
async function createUserWithSupabaseAuth(userData) {
  const client = await pool.connect();
  let authUserId = null;
  
  try {
    console.log(`\n📝 Creating user: ${userData.name} (${userData.email})`);
    console.log('─'.repeat(60));
    
    // Step 1: Create user in Supabase Auth
    console.log('1️⃣  Creating Supabase Auth user...');
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        name: userData.name,
        role: userData.role
      }
    });
    
    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('   ⚠️  User already exists in Supabase Auth');
        return { success: false, reason: 'User already exists in Supabase Auth' };
      }
      throw authError;
    }
    
    authUserId = authData.user.id;
    console.log(`   ✅ Supabase Auth user created: ${authUserId}`);
    
    await client.query('BEGIN');
    
    // Step 2: Handle MSME (if role requires it)
    let msmeId = userData.msmeId;
    let msmeName = userData.company;
    
    if (['MSME_Seller', 'MSME_Buyer', 'Admin', 'Super_Admin'].includes(userData.role)) {
      if (!msmeId && userData.company) {
        // Create new MSME
        console.log('2️⃣  Creating MSME company...');
        const msmeResult = await client.query(
          `INSERT INTO core.msmes (msme_id, name, city_type, created_at, updated_at) 
           VALUES (gen_random_uuid(), $1, 'urban', NOW(), NOW()) 
           RETURNING msme_id, name`,
          [userData.company]
        );
        msmeId = msmeResult.rows[0].msme_id;
        msmeName = msmeResult.rows[0].name;
        console.log(`   ✅ MSME created: ${msmeName} (${msmeId})`);
      } else if (msmeId) {
        console.log(`2️⃣  Using existing MSME: ${msmeId}`);
      } else {
        throw new Error('MSME company name or ID required for this role');
      }
    }
    
    // Step 3: Create user profile in core.users
    console.log('3️⃣  Creating user profile in core.users...');
    const userResult = await client.query(
      `INSERT INTO core.users (
        user_id, email, name, role, msme_id, 
        is_active, created_at, updated_at
      ) 
      VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
      RETURNING user_id, email, name, role, msme_id`,
      [authUserId, userData.email, userData.name, userData.role, msmeId]
    );
    
    const user = userResult.rows[0];
    console.log(`   ✅ User profile created in core.users`);
    
    await client.query('COMMIT');
    
    // Success summary
    console.log('\n' + '═'.repeat(60));
    console.log('✅ USER CREATED SUCCESSFULLY');
    console.log('═'.repeat(60));
    console.log(`Name:     ${user.name}`);
    console.log(`Email:    ${user.email}`);
    console.log(`Password: ${userData.password}`);
    console.log(`Role:     ${user.role}`);
    console.log(`Auth ID:  ${authUserId}`);
    if (msmeId) {
      console.log(`Company:  ${msmeName}`);
      console.log(`MSME ID:  ${msmeId}`);
    }
    console.log('═'.repeat(60));
    console.log('\n✨ User can now login with these credentials!\n');
    
    return {
      success: true,
      user: {
        ...user,
        authUserId,
        msmeName,
        password: userData.password
      }
    };
    
  } catch (error) {
    await client.query('ROLLBACK');
    
    // If core.users creation failed, delete the auth user
    if (authUserId && error.message !== 'User already exists in Supabase Auth') {
      console.log('\n⚠️  Rolling back: Deleting Supabase Auth user...');
      try {
        await supabase.auth.admin.deleteUser(authUserId);
        console.log('   ✅ Supabase Auth user deleted');
      } catch (deleteError) {
        console.log('   ⚠️  Could not delete auth user:', deleteError.message);
      }
    }
    
    console.error('\n❌ Error:', error.message);
    return { success: false, reason: error.message };
    
  } finally {
    client.release();
  }
}

/**
 * Create multiple users in batch
 */
async function createMultipleUsers(usersArray) {
  console.log('\n🚀 Creating Multiple Users with Supabase Auth\n');
  console.log('═'.repeat(60));
  
  const results = [];
  
  for (const userData of usersArray) {
    const result = await createUserWithSupabaseAuth(userData);
    results.push({ userData, result });
    
    // Small delay between creations
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Summary
  console.log('\n\n' + '═'.repeat(60));
  console.log('📊 BATCH CREATION SUMMARY');
  console.log('═'.repeat(60));
  
  const successful = results.filter(r => r.result.success);
  const failed = results.filter(r => !r.result.success);
  
  console.log(`\n✅ Successfully created: ${successful.length}`);
  console.log(`❌ Failed/Skipped: ${failed.length}\n`);
  
  if (successful.length > 0) {
    console.log('═'.repeat(60));
    console.log('🔑 USER CREDENTIALS');
    console.log('═'.repeat(60));
    
    successful.forEach(({ userData, result }) => {
      console.log(`\n${userData.name} (${userData.role})`);
      console.log('─'.repeat(60));
      console.log(`Email:    ${userData.email}`);
      console.log(`Password: ${userData.password}`);
      if (result.user.msmeName) {
        console.log(`Company:  ${result.user.msmeName}`);
      }
    });
  }
  
  if (failed.length > 0) {
    console.log('\n' + '═'.repeat(60));
    console.log('⚠️  FAILED/SKIPPED USERS');
    console.log('═'.repeat(60));
    
    failed.forEach(({ userData, result }) => {
      console.log(`\n${userData.name}: ${result.reason}`);
    });
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('✨ Batch user creation complete!\n');
  
  await pool.end();
}

// Command line interface
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('\n📝 Usage:\n');
  console.log('Single user:');
  console.log('  node create-user-direct.js <email> <password> <name> <role> [company]\n');
  console.log('Batch mode:');
  console.log('  node create-user-direct.js --batch\n');
  console.log('Available Roles:');
  console.log('  - Driver');
  console.log('  - Admin');
  console.log('  - Super_Admin');
  console.log('  - MSME_Seller');
  console.log('  - MSME_Buyer\n');
  console.log('Examples:');
  console.log('  node create-user-direct.js driver@test.com Pass@123 "Test Driver" Driver');
  console.log('  node create-user-direct.js seller@abc.com Pass@123 "ABC Seller" MSME_Seller "ABC Manufacturing"');
  console.log('  node create-user-direct.js --batch\n');
  process.exit(0);
}

// Batch mode
if (args[0] === '--batch') {
  const batchUsers = [
    {
      email: 'admin@msme.com',
      password: 'Admin@123',
      name: 'System Admin',
      role: 'Super_Admin',
      company: 'MSME Logistics Platform'
    },
    {
      email: 'seller1@example.com',
      password: 'Seller@123',
      name: 'Seller One',
      role: 'MSME_Seller',
      company: 'Seller One Enterprises'
    },
    {
      email: 'buyer1@example.com',
      password: 'Buyer@123',
      name: 'Buyer One',
      role: 'MSME_Buyer',
      company: 'Buyer One Distributors'
    },
    {
      email: 'driver1@example.com',
      password: 'Driver@123',
      name: 'Driver One',
      role: 'Driver'
    }
  ];
  
  createMultipleUsers(batchUsers).catch(error => {
    console.error('\n❌ Fatal error:', error);
    pool.end();
    process.exit(1);
  });
} else {
  // Single user mode
  const [email, password, name, role, company] = args;
  
  // Validate role
  const validRoles = ['Driver', 'Admin', 'Super_Admin', 'MSME_Seller', 'MSME_Buyer'];
  if (!validRoles.includes(role)) {
    console.log(`\n❌ Invalid role: ${role}`);
    console.log(`Valid roles: ${validRoles.join(', ')}\n`);
    process.exit(1);
  }
  
  createUserWithSupabaseAuth({ email, password, name, role, company })
    .then(() => pool.end())
    .catch(error => {
      console.error('\n❌ Fatal error:', error);
      pool.end();
      process.exit(1);
    });
}
