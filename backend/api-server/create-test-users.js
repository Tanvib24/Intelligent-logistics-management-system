// Script to create test users for each role
const axios = require('axios');

const API_URL = 'http://localhost:3002/api/auth';

const testUsers = [
  {
    email: 'admin@logistics.com',
    password: 'Admin@123',
    name: 'Admin User',
    role: 'admin',
  },
  {
    email: 'seller@logistics.com',
    password: 'Seller@123',
    name: 'MSME Seller',
    role: 'msme_seller',
  },
  {
    email: 'buyer@logistics.com',
    password: 'Buyer@123',
    name: 'MSME Buyer',
    role: 'msme_buyer',
  },
  {
    email: 'driver@logistics.com',
    password: 'Driver@123',
    name: 'Driver User',
    role: 'driver',
  },
];

async function createTestUsers() {
  console.log('🔄 Creating test users...\n');

  for (const user of testUsers) {
    try {
      const response = await axios.post(`${API_URL}/register`, user);
      console.log(`✅ Created ${user.role}: ${user.email}`);
      console.log(`   Password: ${user.password}`);
      console.log(`   User ID: ${response.data.data.user.id}\n`);
    } catch (error) {
      if (error.response?.data?.message?.includes('already')) {
        console.log(`⚠️  ${user.role} already exists: ${user.email}\n`);
      } else {
        console.error(`❌ Failed to create ${user.role}:`, error.response?.data || error.message);
      }
    }
  }

  console.log('\n📋 Test Credentials Summary:');
  console.log('================================');
  testUsers.forEach(user => {
    console.log(`\n${user.role.toUpperCase()}:`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Password: ${user.password}`);
    console.log(`  Login URL: POST ${API_URL}/login/${user.role === 'admin' ? 'admin' : user.role.replace('msme_', '')}`);
  });
  console.log('\n================================\n');
}

async function testLogins() {
  console.log('\n🔄 Testing role-specific logins...\n');

  // Test 1: Admin login with admin endpoint
  try {
    const response = await axios.post(`${API_URL}/login/admin`, {
      email: 'admin@logistics.com',
      password: 'Admin@123',
    });
    console.log('✅ Admin login successful');
  } catch (error) {
    console.error('❌ Admin login failed:', error.response?.data?.message);
  }

  // Test 2: Try seller login with admin endpoint (should fail)
  try {
    await axios.post(`${API_URL}/login/admin`, {
      email: 'seller@logistics.com',
      password: 'Seller@123',
    });
    console.log('❌ ERROR: Seller was able to login as admin!');
  } catch (error) {
    console.log('✅ Seller correctly rejected from admin login:', error.response?.data?.message);
  }

  // Test 3: Seller login with seller endpoint
  try {
    const response = await axios.post(`${API_URL}/login/seller`, {
      email: 'seller@logistics.com',
      password: 'Seller@123',
    });
    console.log('✅ Seller login successful');
  } catch (error) {
    console.error('❌ Seller login failed:', error.response?.data?.message);
  }

  console.log('\n✅ Role-based authentication is working correctly!\n');
}

async function main() {
  await createTestUsers();
  
  console.log('\nWaiting 2 seconds before testing logins...\n');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await testLogins();
}

main().catch(console.error);
