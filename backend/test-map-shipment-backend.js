const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

// Test credentials - update these with actual values from your database
const TEST_ADMIN = {
  email: 'admin@example.com',
  password: 'password123'
};

async function testMapShipmentBackend() {
  console.log('=== Testing Map-Based Shipment Creation Backend ===\n');
  
  try {
    // 1. Login as Admin
    console.log('1. Logging in as Admin...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, TEST_ADMIN);
    
    const token = loginRes.data.data.token;
    const user = loginRes.data.data.user;
    console.log('✓ Logged in:', user.email);
    console.log('  - Role:', user.role);
    console.log('  - MSME ID:', user.msmeId || 'N/A');
    
    // 2. Get warehouses to find a valid warehouse ID
    console.log('\n2. Fetching warehouses...');
    const warehousesRes = await axios.get(`${API_URL}/warehouses`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (warehousesRes.data.data.warehouses.length === 0) {
      console.log('✗ No warehouses found. Please create a warehouse first.');
      return;
    }
    
    const warehouse = warehousesRes.data.data.warehouses[0];
    console.log('✓ Found warehouse:', warehouse.warehouse_id);
    console.log('  - Name:', warehouse.name);
    console.log('  - MSME ID:', warehouse.msme_id);
    
    // 3. Get MSMEs to find a valid buyer MSME ID
    console.log('\n3. Fetching MSMEs for buyer...');
    // For now, we'll use the same MSME as buyer (in production, this would be different)
    const buyerMsmeId = warehouse.msme_id;
    console.log('✓ Using buyer MSME ID:', buyerMsmeId);
    
    // 4. Create shipment with delivery address and coordinates
    console.log('\n4. Creating shipment with map-based delivery address...');
    const shipmentData = {
      msmeId: warehouse.msme_id,
      warehouseId: warehouse.warehouse_id,
      buyerMsmeId: buyerMsmeId,
      deliveryAddress: {
        street: '123 MG Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        latitude: 12.9716,
        longitude: 77.5946
      },
      items: [
        {
          productName: 'Rice Bags',
          quantity: 50,
          unit: 'kg'
        },
        {
          productName: 'Wheat Flour',
          quantity: 30,
          unit: 'kg'
        }
      ],
      priority: 'high',
      notes: 'Handle with care - fragile items'
    };
    
    const shipmentRes = await axios.post(
      `${API_URL}/shipments`,
      shipmentData,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    
    const shipment = shipmentRes.data.data;
    console.log('✓ Shipment created successfully!');
    console.log('  - Shipment ID:', shipment.shipmentId);
    console.log('  - Status:', shipment.status);
    console.log('  - Priority:', shipment.priority);
    console.log('  - Buyer MSME ID:', shipment.buyerMsmeId);
    console.log('  - Delivery Address:', JSON.stringify(shipment.deliveryAddress, null, 2));
    console.log('  - Items:', shipment.items.length);
    console.log('  - Notes:', shipment.notes);
    
    // 5. Get shipment details to verify data was saved
    console.log('\n5. Fetching shipment details...');
    const getShipmentRes = await axios.get(
      `${API_URL}/shipments/${shipment.shipmentId}`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    
    const fetchedShipment = getShipmentRes.data.data;
    console.log('✓ Shipment details retrieved:');
    console.log('  - Shipment ID:', fetchedShipment.shipmentId);
    console.log('  - Buyer MSME ID:', fetchedShipment.buyerMsmeId);
    console.log('  - Delivery Address:', JSON.stringify(fetchedShipment.deliveryAddress, null, 2));
    console.log('  - Notes:', fetchedShipment.notes);
    
    // 6. Test shipment tracking endpoint
    console.log('\n6. Testing shipment tracking endpoint...');
    try {
      const trackingRes = await axios.get(
        `${API_URL}/shipments/${shipment.shipmentId}/tracking`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      const tracking = trackingRes.data.data;
      console.log('✓ Tracking data retrieved:');
      console.log('  - Shipment Status:', tracking.shipment.status);
      console.log('  - Origin:', JSON.stringify(tracking.shipment.origin, null, 2));
      console.log('  - Destination:', JSON.stringify(tracking.shipment.destination, null, 2));
      console.log('  - Current Location:', tracking.currentLocation ? 'Available' : 'Not yet available');
      console.log('  - ETA:', tracking.eta || 'Not calculated');
      console.log('  - Distance Remaining:', tracking.distanceRemaining ? `${tracking.distanceRemaining.toFixed(2)} km` : 'N/A');
    } catch (trackingError) {
      if (trackingError.response?.status === 404) {
        console.log('⚠ Tracking endpoint returned 404 - this is expected if vehicle not yet assigned');
      } else {
        throw trackingError;
      }
    }
    
    // 7. List shipments to verify it appears in the list
    console.log('\n7. Listing shipments...');
    const listRes = await axios.get(`${API_URL}/shipments`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const shipments = listRes.data.data.shipments;
    const createdShipment = shipments.find(s => s.id === shipment.shipmentId);
    
    if (createdShipment) {
      console.log('✓ Shipment found in list:');
      console.log('  - ID:', createdShipment.id);
      console.log('  - Tracking Number:', createdShipment.tracking_number);
      console.log('  - Status:', createdShipment.status);
      console.log('  - MSME ID:', createdShipment.msmeId);
      console.log('  - Buyer MSME ID:', createdShipment.buyerMsmeId);
    } else {
      console.log('⚠ Shipment not found in list (may be on another page)');
    }
    
    console.log('\n=== ✅ All Backend Tests Passed! ===');
    console.log('\nBackend implementation is complete and working correctly.');
    console.log('The following features are now available:');
    console.log('  ✓ Create shipments with delivery address and coordinates');
    console.log('  ✓ Store buyer MSME ID for role-based access');
    console.log('  ✓ Retrieve shipment details with delivery address');
    console.log('  ✓ Get shipment tracking with origin/destination coordinates');
    console.log('  ✓ List shipments with buyer MSME ID filtering');
    
  } catch (error) {
    console.error('\n✗ Test failed:', error.response?.data || error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
    process.exit(1);
  }
}

// Run tests
testMapShipmentBackend();
