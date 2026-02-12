const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './api-server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Users to set passwords for
const users = [
  { email: 'driver@test.com', password: 'Test@123' },
  { email: 'admin@test.com', password: 'Test@123' },
  { email: 'superadmin@test.com', password: 'Test@123' },
  { email: 'seller@test.com', password: 'Test@123' },
  { email: 'buyer@test.com', password: 'Test@123' }
];

async function setUserPasswords() {
  console.log('Setting passwords for Supabase Auth users...\n');
  
  for (const user of users) {
    try {
      console.log(`Setting password for ${user.email}...`);
      
      // Get user by email
      const { data: { users: foundUsers }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      
      if (listError) {
        console.error(`❌ Error listing users:`, listError.message);
        continue;
      }
      
      const foundUser = foundUsers.find(u => u.email === user.email);
      
      if (!foundUser) {
        console.error(`❌ User not found: ${user.email}`);
        continue;
      }
      
      // Update user password
      const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
        foundUser.id,
        { password: user.password }
      );
      
      if (error) {
        console.error(`❌ Failed to set password for ${user.email}:`, error.message);
      } else {
        console.log(`✅ Password set for ${user.email}`);
      }
      
    } catch (error) {
      console.error(`❌ Error processing ${user.email}:`, error.message);
    }
  }
  
  console.log('\n✅ Password setup complete!');
  console.log('\nYou can now login with:');
  console.log('Email: driver@test.com, Password: Test@123');
  console.log('Email: admin@test.com, Password: Test@123');
  console.log('Email: superadmin@test.com, Password: Test@123');
  console.log('Email: seller@test.com, Password: Test@123');
  console.log('Email: buyer@test.com, Password: Test@123');
}

setUserPasswords();
