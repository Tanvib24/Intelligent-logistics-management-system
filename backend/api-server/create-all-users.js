const axios = require('axios');

const users = [
  { email: 'admin@logistics.com', password: 'Admin@123', name: 'Admin User', role: 'admin' },
  { email: 'seller@logistics.com', password: 'Seller@123', name: 'MSME Seller', role: 'msme_seller' },
  { email: 'buyer@logistics.com', password: 'Buyer@123', name: 'MSME Buyer', role: 'msme_buyer' },
  { email: 'driver@logistics.com', password: 'Driver@123', name: 'Driver User', role: 'driver' },
];

async function createUsers() {
  console.log('🔄 Creating test users...\n');
  
  for (const user of users) {
    try {
      await axios.post('http://localhost:3002/api/auth/register', user);
      console.log(`✅ Created ${user.role}: ${user.email} / ${user.password}`);
    } catch (err) {
      if (err.response?.data?.error?.code === 'USER_EXISTS') {
        console.log(`⚠️  Already exists: ${user.email}`);
      } else {
        console.log(`❌ Failed ${user.email}:`, err.response?.data?.error?.message);
      }
    }
  }
  
  console.log('\n✅ Done! Your test credentials:\n');
  console.log('┌─────────────┬──────────────────────────┬──────────────┬────────────────────────────┐');
  console.log('│ Role        │ Email                    │ Password     │ Login Endpoint             │');
  console.log('├─────────────┼──────────────────────────┼──────────────┼────────────────────────────┤');
  console.log('│ Admin       │ admin@logistics.com      │ Admin@123    │ /api/auth/login/admin      │');
  console.log('│ Seller      │ seller@logistics.com     │ Seller@123   │ /api/auth/login/seller     │');
  console.log('│ Buyer       │ buyer@logistics.com      │ Buyer@123    │ /api/auth/login/buyer      │');
  console.log('│ Driver      │ driver@logistics.com     │ Driver@123   │ /api/auth/login/driver     │');
  console.log('└─────────────┴──────────────────────────┴──────────────┴────────────────────────────┘');
  console.log('\n🎉 You can now login with these credentials!');
  console.log('   Frontend: http://localhost:5174/');
  console.log('   Backend:  http://localhost:3002/\n');
}

createUsers();
