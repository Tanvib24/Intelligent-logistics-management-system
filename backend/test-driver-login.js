const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './api-server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyYXdpb3hhaGZpbmpvY2R5ZWxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MjY3MjksImV4cCI6MjA4NjMwMjcyOX0._l8XYwgfEvyRIE1f1C_9_5L2vx_rOY-OYYXTtyH3pmI';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testDriverLogin() {
  console.log('Testing driver login...\n');
  
  const email = 'driver@test.com';
  const password = 'Test@123'; // Default password after running set-user-passwords.js
  
  try {
    // Step 1: Try to authenticate with Supabase Auth
    console.log('Step 1: Authenticating with Supabase Auth...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (authError) {
      console.error('❌ Auth failed:', authError.message);
      return;
    }
    
    console.log('✅ Auth successful!');
    console.log('User ID:', authData.user.id);
    console.log('Email:', authData.user.email);
    
    // Step 2: Try to get user profile from core.users
    console.log('\nStep 2: Fetching user profile from core.users...');
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', authData.user.id)
      .maybeSingle();
    
    if (profileError) {
      console.error('❌ Profile fetch failed:', profileError.message);
      return;
    }
    
    if (!profile) {
      console.error('❌ No profile found in core.users for user_id:', authData.user.id);
      console.log('\nChecking if user exists in auth.users but not in core.users...');
      
      // Check all users in core.users
      const { data: allUsers, error: allError } = await supabase
        .from('users')
        .select('user_id, email, name, role');
      
      if (allError) {
        console.error('Error fetching all users:', allError.message);
      } else {
        console.log('\nAll users in core.users:');
        console.table(allUsers);
      }
      return;
    }
    
    console.log('✅ Profile found!');
    console.log('Profile:', JSON.stringify(profile, null, 2));
    
    // Step 3: Check if user is active
    if (!profile.is_active) {
      console.error('❌ Account is inactive');
      return;
    }
    
    console.log('\n✅ Login successful! User can access driver portal.');
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testDriverLogin();
