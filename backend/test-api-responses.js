/**
 * Test API Response Format
 * 
 * This script tests that the API returns data in the format the frontend expects.
 * Run this after starting the backend server to verify the fix.
 */

const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000/api';

// Test credentials - update with your actual user
const TEST_USER = {
  email: 'test@example.com',
  password: 'password123'
};

let authToken = '';

async function login() {
  try {
    console.log('🔐 Logging in...');
    const response = await axios.post(`${API_BASE_URL}/auth/login`, TEST_USER);
    
    if (response.data.success && response.data.data.token) {
      authToken = response.data.data.token;
      console.log('✅ Login successful\n');
      return true;
    } else {
      console.log('❌ Login failed - unexpected response format');
      console.log('Response:', JSON.stringify(response.data, null, 2));
      return false;
    }
  } catch (error) {
    console.log('❌ Login failed:', error.response?.data?.message || error.message);
    console.log('\n⚠️  Update TEST_USER credentials in this script with a valid user\n');
    return false;
  }
}

async function testEndpoint(name, endpoint, expectedFields) {
  try {
    console.log(`\n📡 Testing ${name}...`);
    console.log(`   GET ${API_BASE_URL}${endpoint}`);
    
    const response = await axios.get(`${API_BASE_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    // Check response structure
    if (!response.data.success) {
      console.log(`❌ Response missing 'success' field`);
      return false;
    }
    
    if (!response.data.data) {
      console.log(`❌ Response missing 'data' field`);
      return false;
    }
    
    const data = response.data.data;
    const entityKey = Object.keys(expectedFields)[0];
    const entities = data[entityKey];
    
    if (!Array.isArray(entities)) {
      console.log(`❌ Expected '${entityKey}' to be an array`);
      console.log(`   Got:`, typeof entities);
      return false;
    }
    
    console.log(`✅ Response structure correct`);
    console.log(`   Found ${entities.length} ${entityKey}`);
    
    if (entities.length > 0) {
      const firstEntity = entities[0];
      const requiredFields = expectedFields[entityKey];
      const missingFields = [];
      const presentFields = [];
      
      for (const field of requiredFields) {
        if (field in firstEntity) {
          presentFields.push(field);
        } else {
          missingFields.push(field);
        }
      }
      
      console.log(`\n   Fields present: ${presentFields.join(', ')}`);
      
      if (missingFields.length > 0) {
        console.log(`   ⚠️  Missing fields: ${missingFields.join(', ')}`);
      }
      
      console.log(`\n   Sample ${entityKey.slice(0, -1)}:`);
      console.log('   ' + JSON.stringify(firstEntity, null, 2).split('\n').join('\n   '));
    } else {
      console.log(`   ℹ️  No ${entityKey} found in database`);
    }
    
    return true;
  } catch (error) {
    console.log(`❌ Request failed:`, error.response?.data?.message || error.message);
    if (error.response?.status === 403) {
      console.log(`   ℹ️  User may not have permission to access this endpoint`);
    }
    return false;
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('API Response Format Test');
  console.log('='.repeat(60));
  
  // Login first
  const loginSuccess = await login();
  if (!loginSuccess) {
    console.log('\n❌ Cannot proceed without authentication\n');
    return;
  }
  
  // Test each endpoint
  const tests = [
    {
      name: 'Vehicles',
      endpoint: '/vehicles',
      expectedFields: {
        vehicles: ['id', 'registration_number', 'type', 'capacity', 'status']
      }
    },
    {
      name: 'Drivers',
      endpoint: '/drivers',
      expectedFields: {
        drivers: ['id', 'name', 'license_number', 'phone', 'status']
      }
    },
    {
      name: 'Warehouses',
      endpoint: '/warehouses',
      expectedFields: {
        warehouses: ['id', 'name', 'location', 'capacity', 'current_stock']
      }
    },
    {
      name: 'Shipments',
      endpoint: '/shipments',
      expectedFields: {
        shipments: ['id', 'tracking_number', 'status', 'estimated_delivery']
      }
    }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    const success = await testEndpoint(test.name, test.endpoint, test.expectedFields);
    if (success) {
      passed++;
    } else {
      failed++;
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(60));
  
  if (failed === 0) {
    console.log('\n✅ All tests passed! API responses match frontend expectations.\n');
  } else {
    console.log('\n❌ Some tests failed. Check the output above for details.\n');
  }
}

// Run tests
runTests().catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
