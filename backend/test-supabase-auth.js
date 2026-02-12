/**
 * Supabase Auth Verification Script
 * 
 * Tests the Supabase Auth integration to verify:
 * 1. Supabase client connection
 * 2. User registration
 * 3. User login
 * 4. Token validation
 * 5. User logout
 */

const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || 'https://hrawioxahfinjocdyelg.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyYXdpb3hhaGZpbmpvY2R5ZWxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MjY3MjksImV4cCI6MjA4NjMwMjcyOX0._l8XYwgfEvyRIE1f1C_9_5L2vx_rOY-OYYXTtyH3pmI';

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

// Test data
const testUser = {
  email: `test-${Date.now()}@example.com`,
  password: 'TestPassword@123',
  name: 'Test User',
  role: 'MSME_Seller',
};

async function testSupabaseAuth() {
  console.log('🔐 Testing Supabase Auth Integration\n');
  console.log('=' .repeat(60));
  
  try {
    // Test 1: Connection
    console.log('\n📡 Test 1: Supabase Connection');
    console.log('-'.repeat(60));
    console.log(`Supabase URL: ${supabaseUrl}`);
    console.log(`Anon Key: ${supabaseAnonKey.substring(0, 30)}...`);
    console.log('✅ Supabase client initialized');

    // Test 2: User Registration
    console.log('\n👤 Test 2: User Registration');
    console.log('-'.repeat(60));
    console.log(`Email: ${testUser.email}`);
    console.log(`Password: ${testUser.password}`);
    console.log(`Name: ${testUser.name}`);
    console.log(`Role: ${testUser.role}`);
    
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: testUser.email,
      password: testUser.password,
      options: {
        data: {
          name: testUser.name,
          role: testUser.role,
        },
      },
    });

    if (signUpError) {
      console.error('❌ Registration failed:', signUpError.message);
      return;
    }

    if (!signUpData.user) {
      console.error('❌ No user returned from registration');
      return;
    }

    console.log('✅ User registered successfully');
    console.log(`   User ID: ${signUpData.user.id}`);
    console.log(`   Email: ${signUpData.user.email}`);
    console.log(`   Created: ${signUpData.user.created_at}`);
    
    if (signUpData.session) {
      console.log(`   Access Token: ${signUpData.session.access_token.substring(0, 30)}...`);
      console.log(`   Refresh Token: ${signUpData.session.refresh_token.substring(0, 30)}...`);
      console.log(`   Expires At: ${new Date(signUpData.session.expires_at * 1000).toISOString()}`);
    }

    // Test 3: User Login
    console.log('\n🔑 Test 3: User Login');
    console.log('-'.repeat(60));
    
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testUser.email,
      password: testUser.password,
    });

    if (signInError) {
      console.error('❌ Login failed:', signInError.message);
      return;
    }

    if (!signInData.user || !signInData.session) {
      console.error('❌ No user or session returned from login');
      return;
    }

    console.log('✅ User logged in successfully');
    console.log(`   User ID: ${signInData.user.id}`);
    console.log(`   Email: ${signInData.user.email}`);
    console.log(`   Access Token: ${signInData.session.access_token.substring(0, 30)}...`);
    console.log(`   Refresh Token: ${signInData.session.refresh_token.substring(0, 30)}...`);

    const accessToken = signInData.session.access_token;
    const refreshToken = signInData.session.refresh_token;

    // Test 4: Get Current User
    console.log('\n👥 Test 4: Get Current User');
    console.log('-'.repeat(60));
    
    const { data: { user }, error: getUserError } = await supabase.auth.getUser(accessToken);

    if (getUserError) {
      console.error('❌ Get user failed:', getUserError.message);
      return;
    }

    if (!user) {
      console.error('❌ No user returned');
      return;
    }

    console.log('✅ User retrieved successfully');
    console.log(`   User ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   User Metadata:`, user.user_metadata);

    // Test 5: Token Refresh
    console.log('\n🔄 Test 5: Token Refresh');
    console.log('-'.repeat(60));
    
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (refreshError) {
      console.error('❌ Token refresh failed:', refreshError.message);
      return;
    }

    if (!refreshData.session) {
      console.error('❌ No session returned from refresh');
      return;
    }

    console.log('✅ Token refreshed successfully');
    console.log(`   New Access Token: ${refreshData.session.access_token.substring(0, 30)}...`);
    console.log(`   New Refresh Token: ${refreshData.session.refresh_token.substring(0, 30)}...`);

    // Test 6: Logout
    console.log('\n🚪 Test 6: User Logout');
    console.log('-'.repeat(60));
    
    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      console.error('❌ Logout failed:', signOutError.message);
      return;
    }

    console.log('✅ User logged out successfully');

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('🎉 All Supabase Auth Tests Passed!');
    console.log('='.repeat(60));
    console.log('\n✅ Supabase Auth is fully functional:');
    console.log('   • User registration works');
    console.log('   • User login works');
    console.log('   • Token validation works');
    console.log('   • Token refresh works');
    console.log('   • User logout works');
    console.log('\n📝 Test User Created:');
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password}`);
    console.log(`   User ID: ${signUpData.user.id}`);
    console.log('\n🔐 Your authentication system is powered by Supabase Auth!');
    
  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    console.error(error);
  }
}

// Run the test
console.log('Starting Supabase Auth verification...\n');
testSupabaseAuth().then(() => {
  console.log('\n✅ Test completed');
  process.exit(0);
}).catch((error) => {
  console.error('\n❌ Test failed:', error);
  process.exit(1);
});
