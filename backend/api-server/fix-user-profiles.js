/**
 * Fix User Profiles Script
 * Re-registers users to ensure profiles are created
 */

const axios = require('axios');

const users = [
  { email: 'admin@logistics.com', password: 'Admin@123', name: 'Admin User', role: 'admin' },
  { email: 'seller@logistics.com', password: 'Seller@123', name: 'MSME Seller', role: 'msme_seller' },
  { email: 'buyer@logistics.com', password: 'Buyer@123', name: 'MSME Buyer', role: 'msme_buyer' },
  { email: 'driver@logistics.com', password: 'Driver@123', name: 'Driver User', role: 'driver' },
];

async function fixUserProfiles() {
  console.log('🔄 Fixing user profiles...\n');
  console.log('This will attempt to register users again.');
  console.log('If they already exist in auth, it will just create the missing profile.\n');
  
  for (const user of users) {
    try {
      const response = await axios.post('http://localhost:3002/api/auth/register', user);
      console.log(`✅ Fixed ${user.role}: ${user.email}`);
    } catch (err) {
      if (err.response?.status === 400 && err.response?.data?.error?.message?.includes('already registered')) {
        console.log(`⚠️  ${user.email} - User exists in auth but profile might be missing`);
        console.log(`   Trying to login to verify...`);
        
        // Try to login to see if profile exists
        try {
          await axios.post('http://localhost:3002/api/auth/login', {
            email: user.email,
            password: user.password
          });
          console.log(`   ✅ Login successful - profile exists!`);
        } catch (loginErr) {
          if (loginErr.response?.data?.error?.message?.includes('User profile not found')) {
            console.log(`   ❌ Profile missing - needs manual fix in Supabase`);
          } else {
            console.log(`   ❌ Login failed:`, loginErr.response?.data?.error?.message);
          }
        }
      } else {
        console.log(`❌ Failed ${user.email}:`, err.response?.data?.error?.message || err.message);
      }
    }
  }
  
  console.log('\n📋 Test Credentials:');
  console.log('┌─────────────┬──────────────────────────┬──────────────┬────────────────────────────┐');
  console.log('│ Role        │ Email                    │ Password     │ Login Endpoint             │');
  console.log('├─────────────┼──────────────────────────┼──────────────┼────────────────────────────┤');
  console.log('│ Admin       │ admin@logistics.com      │ Admin@123    │ /api/auth/login/admin      │');
  console.log('│ Seller      │ seller@logistics.com     │ Seller@123   │ /api/auth/login/seller     │');
  console.log('│ Buyer       │ buyer@logistics.com      │ Buyer@123    │ /api/auth/login/buyer      │');
  console.log('│ Driver      │ driver@logistics.com     │ Driver@123   │ /api/auth/login/driver     │');
  console.log('└─────────────┴──────────────────────────┴──────────────┴────────────────────────────┘');
}

fixUserProfiles().catch(console.error);
