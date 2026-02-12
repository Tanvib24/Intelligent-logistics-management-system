const axios = require('axios');

const API_URL = 'http://localhost:3002/api';

async function testSuperAdminLogin() {
  console.log('Testing Super Admin Login Flow...\n');
  
  try {
    // Step 1: Login
    console.log('Step 1: Logging in as Super Admin...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'superadmin@test.com',
      password: 'Test@123'
    });
    
    console.log('Login Response Status:', loginResponse.status);
    console.log('Login Response Data:', JSON.stringify(loginResponse.data, null, 2));
    
    const authData = loginResponse.data.data || loginResponse.data;
    const token = authData.session?.access_token;
    
    if (!token) {
      console.error('\n❌ ERROR: No access token in response!');
      return;
    }
    
    console.log('\n✓ Token received:', token.substring(0, 50) + '...');
    console.log('✓ User:', authData.user);
    
    // Step 2: Test dashboard/stats endpoint with token
    console.log('\n\nStep 2: Testing /dashboard/stats with token...');
    const statsResponse = await axios.get(`${API_URL}/dashboard/stats`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('Stats Response Status:', statsResponse.status);
    console.log('Stats Response Data:', JSON.stringify(statsResponse.data, null, 2));
    
    console.log('\n\n✅ SUCCESS: Super Admin login and dashboard access working!');
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.response?.status, error.response?.statusText);
    console.error('Error Details:', error.response?.data);
    console.error('Full Error:', error.message);
  }
}

testSuperAdminLogin();
