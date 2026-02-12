const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testSuperAdminLogin() {
  console.log('Testing Super Admin login and dashboard access...\n');
  
  try {
    // Step 1: Login
    console.log('Step 1: Logging in as Super Admin...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'superadmin@test.com',
      password: 'Test@123'
    });
    
    console.log('✅ Login successful!\n');
    const token = loginResponse.data.data?.session?.access_token;
    console.log('Token received:', token ? token.substring(0, 50) + '...' : 'MISSING');
    
    if (!token) {
      console.error('❌ No token in response!');
      return;
    }
    
    // Step 2: Test dashboard stats endpoint
    console.log('\nStep 2: Testing /dashboard/stats endpoint...');
    const statsResponse = await axios.get(`${API_URL}/dashboard/stats`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Dashboard stats retrieved successfully!\n');
    console.log('Stats data:');
    console.log(JSON.stringify(statsResponse.data, null, 2));
    
  } catch (error) {
    if (error.response) {
      console.error('❌ Request failed:', error.response.status, error.response.statusText);
      console.error('Error data:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('❌ Error:', error.message);
    }
  }
}

testSuperAdminLogin();
