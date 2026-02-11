/**
 * Sync User Profiles Script
 * Creates missing user profiles in public.users table for existing Supabase Auth users
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const testUsers = [
  { email: 'admin@logistics.com', name: 'Admin User', role: 'admin' },
  { email: 'seller@logistics.com', name: 'MSME Seller', role: 'msme_seller' },
  { email: 'buyer@logistics.com', name: 'MSME Buyer', role: 'msme_buyer' },
  { email: 'driver@logistics.com', name: 'Driver User', role: 'driver' },
];

async function syncUserProfiles() {
  console.log('🔄 Syncing user profiles...\n');

  for (const userData of testUsers) {
    try {
      // Get auth user by email
      const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();
      
      if (listError) {
        console.error(`❌ Failed to list users:`, listError.message);
        continue;
      }

      const authUser = authUsers.users.find(u => u.email === userData.email);
      
      if (!authUser) {
        console.log(`⚠️  Auth user not found: ${userData.email}`);
        continue;
      }

      // Check if profile exists
      const { data: existingProfile, error: checkError } = await supabase
        .from('users')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (checkError) {
        console.error(`❌ Error checking profile for ${userData.email}:`, checkError.message);
        continue;
      }

      if (existingProfile) {
        console.log(`✅ Profile already exists: ${userData.email}`);
        continue;
      }

      // Create profile
      const { data: newProfile, error: createError } = await supabase
        .from('users')
        .insert({
          user_id: authUser.id,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (createError) {
        console.error(`❌ Failed to create profile for ${userData.email}:`, createError.message);
        continue;
      }

      console.log(`✅ Created profile: ${userData.email} (${userData.role})`);
    } catch (err) {
      console.error(`❌ Error processing ${userData.email}:`, err.message);
    }
  }

  console.log('\n✅ Sync complete!\n');
  console.log('Your test credentials:');
  console.log('┌─────────────┬──────────────────────────┬──────────────┬────────────────────────────┐');
  console.log('│ Role        │ Email                    │ Password     │ Login Endpoint             │');
  console.log('├─────────────┼──────────────────────────┼──────────────┼────────────────────────────┤');
  console.log('│ Admin       │ admin@logistics.com      │ Admin@123    │ /api/auth/login/admin      │');
  console.log('│ Seller      │ seller@logistics.com     │ Seller@123   │ /api/auth/login/seller     │');
  console.log('│ Buyer       │ buyer@logistics.com      │ Buyer@123    │ /api/auth/login/buyer      │');
  console.log('│ Driver      │ driver@logistics.com     │ Driver@123   │ /api/auth/login/driver     │');
  console.log('└─────────────┴──────────────────────────┴──────────────┴────────────────────────────┘');
  console.log('\n🎉 You can now login with these credentials!');
}

syncUserProfiles().catch(console.error);
