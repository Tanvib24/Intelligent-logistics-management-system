const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testTanviLogin() {
  console.log('\n🧪 Testing Tanvi Login\n');
  console.log('═'.repeat(60));
  
  try {
    // Step 1: Login
    console.log('\n1️⃣ Attempting login...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'tanvibandebuche@gmail.com',
      password: 'Tanvi@12345'
    });
    
    console.log('✅ Login successful!');
    console.log('User:', loginResponse.data.data.user);
    console.log('Token:', loginResponse.data.data.token.substring(0, 20) + '...');
    
    const token = loginResponse.data.data.token;
    
    // Step 2: Get dashboard stats
    console.log('\n2️⃣ Fetching dashboard stats...');
    const statsResponse = await axios.get(`${API_URL}/dashboard/stats`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Dashboard stats loaded!');
    console.log('Stats:', statsResponse.data.data);
    
    console.log('\n' + '═'.repeat(60));
    console.log('✨ All tests passed!\n');
    
  } catch (error) {
    console.error('\n❌ Error occurred:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    console.log('\n' + '═'.repeat(60));
  }
}

testTanviLogin();
