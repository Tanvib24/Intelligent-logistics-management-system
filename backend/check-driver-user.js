const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './api-server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY not found in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkDriverUser() {
  console.log('Checking driver user setup...\n');
  
  try {
    // Step 1: Check Supabase Auth users
    console.log('Step 1: Checking Supabase Auth users...');
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Failed to list auth users:', authError.message);
      return;
    }
    
    console.log(`Found ${authUsers.users.length} users in Supabase Auth:`);
    authUsers.users.forEach(user => {
      console.log(`  - ${user.email} (ID: ${user.id})`);
    });
    
    // Step 2: Check core.users table
    console.log('\nStep 2: Checking core.users table...');
    const { data: coreUsers, error: coreError } = await supabase
      .schema('core')
      .from('users')
      .select('user_id, email, name, role, is_active');
    
    if (coreError) {
      console.error('❌ Failed to query core.users:', coreError.message);
      return;
    }
    
    console.log(`Found ${coreUsers.length} users in core.users:`);
    console.table(coreUsers);
    
    // Step 3: Check for mismatches
    console.log('\nStep 3: Checking for mismatches...');
    const authEmails = new Set(authUsers.users.map(u => u.email));
    const coreEmails = new Set(coreUsers.map(u => u.email));
    
    const inAuthNotCore = authUsers.users.filter(u => !coreEmails.has(u.email));
    const inCoreNotAuth = coreUsers.filter(u => !authEmails.has(u.email));
    
    if (inAuthNotCore.length > 0) {
      console.log('\n⚠️  Users in Supabase Auth but NOT in core.users:');
      inAuthNotCore.forEach(user => {
        console.log(`  - ${user.email} (ID: ${user.id})`);
      });
    }
    
    if (inCoreNotAuth.length > 0) {
      console.log('\n⚠️  Users in core.users but NOT in Supabase Auth:');
      inCoreNotAuth.forEach(user => {
        console.log(`  - ${user.email} (ID: ${user.user_id})`);
      });
    }
    
    if (inAuthNotCore.length === 0 && inCoreNotAuth.length === 0) {
      console.log('\n✅ All users are properly synced between Supabase Auth and core.users!');
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

checkDriverUser();
