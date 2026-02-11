const axios = require('axios');

async function quickTest() {
  console.log('🔄 Quick Registration & Login Test\n');
  
  // Register
  console.log('1️⃣ Registering new user...');
  try {
    const res = await axios.post('http://localhost:3002/api/auth/register', {
      email: 'quicktest@example.com',
      password: 'Quick@12345',
      name: 'Quick Test User',
      role: 'msme_seller',
    });
    console.log('✅ Registration successful!');
    console.log('   User:', res.data.data.user.email);
    console.log('   Role:', res.data.data.user.role);
    console.log('   Token:', res.data.data.session.access_token.substring(0, 30) + '...\n');
  } catch (err) {
    console.log('❌ Registration failed:', err.response?.data?.error?.message || err.message);
    console.log('');
  }
  
  // Login
  console.log('2️⃣ Logging in...');
  try {
    const res = await axios.post('http://localhost:3002/api/auth/login/seller', {
      email: 'quicktest@example.com',
      password: 'Quick@12345',
    });
    console.log('✅ Login successful!');
    console.log('   User:', res.data.data.user.email);
    console.log('   Role:', res.data.data.user.role);
    console.log('   Token:', res.data.data.session.access_token.substring(0, 30) + '...\n');
    
    console.log('🎉 Everything is working!\n');
  } catch (err) {
    console.log('❌ Login failed:', err.response?.data?.error?.message || err.message);
    console.log('');
  }
}

quickTest();
