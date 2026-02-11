const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

// Test warehouse creation with correct structure
async function testWarehouseCreation() {
  try {
    console.log('Testing warehouse creation...\n');

    // Login as Super Admin
    console.log('1. Logging in as Super Admin...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'maheenmeshram.skill02@gmail.com',
      password: 'Maheen@2115'
    });

    const token = loginResponse.data.data.token;
    const msmeId = loginResponse.data.data.user.msmeId;
    console.log('✓ Login successful');
    console.log(`  MSME ID: ${msmeId}\n`);

    // Create warehouse with correct structure
    console.log('2. Creating warehouse...');
    const warehouseData = {
      msmeId: msmeId,
      name: 'Test Warehouse Alpha',
      address: {
        street: '123 Industrial Area',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        latitude: 19.0760,
        longitude: 72.8777
      },
      contactPerson: {
        name: 'Rajesh Kumar',
        phone: '9876543210',
        email: 'rajesh@example.com'
      },
      capacity: {
        totalArea: 5000,
        storageType: 'Dry Storage'
      }
    };

    console.log('Request data:', JSON.stringify(warehouseData, null, 2));

    const createResponse = await axios.post(
      `${API_URL}/warehouses`,
      warehouseData,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    console.log('✓ Warehouse created successfully');
    console.log('Response:', JSON.stringify(createResponse.data, null, 2));

  } catch (error) {
    console.error('✗ Error:', error.response?.data || error.message);
    if (error.response?.data?.errors) {
      console.error('Validation errors:', error.response.data.errors);
    }
  }
}

testWarehouseCreation();
