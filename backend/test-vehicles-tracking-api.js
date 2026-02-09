const axios = require('axios');

async function testVehiclesAPI() {
  try {
    console.log('Testing vehicles API with tracking data...\n');
    
    // First login to get token
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'maheenmeshram.skill02@gmail.com',
      password: 'Maheen@2115'
    });
    
    const token = loginResponse.data.data.token;
    console.log('✓ Logged in successfully\n');
    
    // Get vehicles list
    const vehiclesResponse = await axios.get('http://localhost:3000/api/vehicles', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('Vehicles API Response:');
    console.log(JSON.stringify(vehiclesResponse.data, null, 2));
    
    const vehicles = vehiclesResponse.data.data.vehicles || vehiclesResponse.data.data;
    
    if (Array.isArray(vehicles)) {
      console.log(`\n✓ Found ${vehicles.length} vehicles`);
      
      vehicles.forEach((vehicle, index) => {
        console.log(`\nVehicle ${index + 1}:`);
        console.log(`  ID: ${vehicle.id}`);
        console.log(`  Type: ${vehicle.type}`);
        console.log(`  Current Location: ${vehicle.currentLocation || vehicle.current_location ? 'YES' : 'NO'}`);
        
        if (vehicle.currentLocation || vehicle.current_location) {
          const loc = vehicle.currentLocation || vehicle.current_location;
          console.log(`  Location: ${JSON.stringify(loc)}`);
        }
      });
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testVehiclesAPI();
