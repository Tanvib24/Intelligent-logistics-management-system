const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testWarehouseList() {
  try {
    console.log('Testing warehouse list...\n');

    // Login as Super Admin
    console.log('1. Logging in as Super Admin...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'maheenmeshram.skill02@gmail.com',
      password: 'Maheen@2115'
    });

    const token = loginResponse.data.data.token;
    console.log('✓ Login successful\n');

    // List warehouses
    console.log('2. Fetching warehouses...');
    const listResponse = await axios.get(`${API_URL}/warehouses`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('✓ Warehouses fetched successfully');
    console.log('Response:', JSON.stringify(listResponse.data, null, 2));

  } catch (error) {
    console.error('✗ Error:', error.response?.data || error.message);
  }
}

testWarehouseList();
