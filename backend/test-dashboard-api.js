const axios = require('axios');

async function testDashboardAPI() {
  try {
    console.log('Testing Dashboard API endpoint...\n');

    // First, login to get a token
    console.log('1. Logging in as admin...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'admin@example.com',
      password: 'Admin@123'
    });

    const token = loginResponse.data.data.token;
    console.log('✅ Login successful\n');

    // Now fetch dashboard stats
    console.log('2. Fetching dashboard stats...');
    const statsResponse = await axios.get('http://localhost:3000/api/dashboard/stats', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('Response structure:');
    console.log(JSON.stringify(statsResponse.data, null, 2));

    console.log('\n3. Stats data:');
    const stats = statsResponse.data.data;
    console.log(`  Total Shipments: ${stats.totalShipments}`);
    console.log(`  Active Shipments: ${stats.activeShipments}`);
    console.log(`  Delivered Today: ${stats.deliveredToday}`);
    console.log(`  Pending Shipments: ${stats.pendingShipments}`);
    console.log(`  Total Vehicles: ${stats.totalVehicles}`);
    console.log(`  Available Vehicles: ${stats.availableVehicles}`);
    console.log(`  Total Drivers: ${stats.totalDrivers}`);
    console.log(`  Available Drivers: ${stats.availableDrivers}`);

    console.log('\n✅ Dashboard API is working correctly!');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testDashboardAPI();
