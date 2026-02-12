const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testLogin() {
  console.log('Testing login response structure...\n');
  
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email: 'driver@test.com',
      password: 'Test@123'
    });
    
    console.log('✅ Login successful!\n');
    console.log('Response structure:');
    console.log(JSON.stringify(response.data, null, 2));
    
    console.log('\n📋 Key fields:');
    console.log('- success:', response.data.success);
    console.log('- data.user.id:', response.data.data?.user?.id);
    console.log('- data.user.email:', response.data.data?.user?.email);
    console.log('- data.user.name:', response.data.data?.user?.name);
    console.log('- data.user.role:', response.data.data?.user?.role);
    console.log('- data.session.access_token:', response.data.data?.session?.access_token ? 'Present' : 'Missing');
    console.log('- data.session.refresh_token:', response.data.data?.session?.refresh_token ? 'Present' : 'Missing');
    
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data || error.message);
  }
}

testLogin();
