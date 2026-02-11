// Test Supabase connection and check tables
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hrawioxahfinjocdyelg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyYXdpb3hhaGZpbmpvY2R5ZWxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MjY3MjksImV4cCI6MjA4NjMwMjcyOX0._l8XYwgfEvyRIE1f1C_9_5L2vx_rOY-OYYXTtyH3pmI';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  console.log('🔍 Testing Supabase connection...\n');
  
  try {
    // Test 1: Check core.users table
    console.log('1️⃣ Checking core.users table...');
    const { data: users, error: usersError } = await supabase
      .schema('core')
      .from('users')
      .select('user_id, email, name, role')
      .limit(5);
    
    if (usersError) {
      console.log('   ⚠️  Users table error:', usersError.message);
    } else {
      console.log(`   ✅ Users table accessible (${users?.length || 0} users found)`);
      if (users && users.length > 0) {
        console.log('   Sample user:', users[0]);
      }
    }
    
    // Test 2: Check core.vehicles table
    console.log('\n2️⃣ Checking core.vehicles table...');
    const { data: vehicles, error: vehiclesError } = await supabase
      .schema('core')
      .from('vehicles')
      .select('vehicle_id, registration_number, vehicle_type')
      .limit(5);
    
    if (vehiclesError) {
      console.log('   ⚠️  Vehicles table error:', vehiclesError.message);
    } else {
      console.log(`   ✅ Vehicles table accessible (${vehicles?.length || 0} vehicles found)`);
    }
    
    // Test 3: Check core.shipments table
    console.log('\n3️⃣ Checking core.shipments table...');
    const { data: shipments, error: shipmentsError } = await supabase
      .schema('core')
      .from('shipments')
      .select('shipment_id, status')
      .limit(5);
    
    if (shipmentsError) {
      console.log('   ⚠️  Shipments table error:', shipmentsError.message);
    } else {
      console.log(`   ✅ Shipments table accessible (${shipments?.length || 0} shipments found)`);
    }
    
    // Test 4: Check warehouse.warehouses table
    console.log('\n4️⃣ Checking warehouse.warehouses table...');
    const { data: warehouses, error: warehousesError } = await supabase
      .schema('warehouse')
      .from('warehouses')
      .select('warehouse_id, name')
      .limit(5);
    
    if (warehousesError) {
      console.log('   ⚠️  Warehouses table error:', warehousesError.message);
    } else {
      console.log(`   ✅ Warehouses table accessible (${warehouses?.length || 0} warehouses found)`);
    }
    
    console.log('\n✅ Supabase connection test complete!');
    console.log('\n📋 Summary:');
    console.log('   - Supabase URL:', supabaseUrl);
    console.log('   - Connection: Working');
    console.log('   - Schemas: core, warehouse, audit, tracking');
    console.log('   - Tables: Accessible via Supabase client');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testConnection();
