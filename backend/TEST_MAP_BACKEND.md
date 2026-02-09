# Testing Map-Based Shipment Backend

## Quick Start

### Prerequisites
1. PostgreSQL database running with `logistics_core1` database
2. Database migration completed (delivery address columns added)
3. API server dependencies installed
4. At least one warehouse and MSME in the database

### Step 1: Start the API Server

```bash
cd msme-smart-logistics/backend/api-server
npm start
```

The server should start on `http://localhost:3000`

### Step 2: Run the Test Script

In a new terminal:

```bash
cd msme-smart-logistics/backend
node test-map-shipment-backend.js
```

## What the Test Does

The test script will:

1. **Login** as an admin user
2. **Fetch warehouses** to get a valid warehouse ID
3. **Create a shipment** with:
   - Delivery address (street, city, state, pincode)
   - GPS coordinates (latitude, longitude)
   - Buyer MSME ID
   - Items list
   - Priority and notes
4. **Retrieve shipment details** to verify data was saved
5. **Test tracking endpoint** to get origin/destination coordinates
6. **List shipments** to verify it appears with buyer MSME ID

## Expected Output

```
=== Testing Map-Based Shipment Creation Backend ===

1. Logging in as Admin...
✓ Logged in: admin@example.com
  - Role: Admin
  - MSME ID: <uuid>

2. Fetching warehouses...
✓ Found warehouse: <uuid>
  - Name: Main Warehouse
  - MSME ID: <uuid>

3. Fetching MSMEs for buyer...
✓ Using buyer MSME ID: <uuid>

4. Creating shipment with map-based delivery address...
✓ Shipment created successfully!
  - Shipment ID: <uuid>
  - Status: created
  - Priority: high
  - Buyer MSME ID: <uuid>
  - Delivery Address: { street, city, state, pincode, lat, lng }
  - Items: 2
  - Notes: Handle with care - fragile items

5. Fetching shipment details...
✓ Shipment details retrieved:
  - Shipment ID: <uuid>
  - Buyer MSME ID: <uuid>
  - Delivery Address: { ... }
  - Notes: Handle with care - fragile items

6. Testing shipment tracking endpoint...
✓ Tracking data retrieved:
  - Shipment Status: created
  - Origin: { latitude, longitude, name }
  - Destination: { latitude, longitude, address }
  - Current Location: Not yet available
  - ETA: Not calculated
  - Distance Remaining: N/A

7. Listing shipments...
✓ Shipment found in list:
  - ID: <uuid>
  - Tracking Number: <short-id>
  - Status: created
  - MSME ID: <uuid>
  - Buyer MSME ID: <uuid>

=== ✅ All Backend Tests Passed! ===
```

## Troubleshooting

### Error: "No warehouses found"
**Solution**: Create a warehouse first using the frontend or API

### Error: "Cannot connect to database"
**Solution**: 
1. Check PostgreSQL is running
2. Verify database credentials in `.env` file
3. Ensure `logistics_core1` database exists

### Error: "Login failed"
**Solution**: Update test credentials in `test-map-shipment-backend.js`:
```javascript
const TEST_ADMIN = {
  email: 'your-admin@example.com',
  password: 'your-password'
};
```

### Error: "Migration not found"
**Solution**: Run the database migration:
```bash
cd msme-smart-logistics/backend
node run-delivery-address-migration.js
```

## Manual Testing with cURL

### Create Shipment
```bash
curl -X POST http://localhost:3000/api/shipments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "msmeId": "MSME_UUID",
    "warehouseId": "WAREHOUSE_UUID",
    "buyerMsmeId": "BUYER_MSME_UUID",
    "deliveryAddress": {
      "street": "123 MG Road",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560001",
      "latitude": 12.9716,
      "longitude": 77.5946
    },
    "items": [
      {
        "productName": "Rice Bags",
        "quantity": 50,
        "unit": "kg"
      }
    ],
    "priority": "high",
    "notes": "Handle with care"
  }'
```

### Get Shipment Details
```bash
curl http://localhost:3000/api/shipments/SHIPMENT_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get Tracking Data
```bash
curl http://localhost:3000/api/shipments/SHIPMENT_ID/tracking \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### List Shipments
```bash
curl http://localhost:3000/api/shipments \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Testing Different User Roles

### Test as MSME Seller
1. Login as MSME Seller user
2. Create shipment for their MSME
3. Verify they can only see their own shipments
4. Try to access another MSME's shipment (should fail)

### Test as MSME Buyer
1. Login as MSME Buyer user
2. List shipments (should only see shipments destined to them)
3. View shipment details (should only work for their shipments)
4. Try to create shipment (should fail - buyers can't create)

### Test as Driver
1. Login as Driver user
2. List shipments (should only see assigned shipments)
3. Try to view unassigned shipment (should fail)

## Verification Checklist

- [ ] Shipment created with delivery address
- [ ] Delivery coordinates saved correctly
- [ ] Buyer MSME ID saved and returned
- [ ] Notes field saved and returned
- [ ] Shipment appears in list with buyer MSME ID
- [ ] Tracking endpoint returns origin/destination
- [ ] Role-based filtering works for sellers
- [ ] Role-based filtering works for buyers
- [ ] Authorization checks prevent unauthorized access

## Next Steps After Testing

1. **Frontend Integration**
   - Test creating shipments from frontend
   - Verify map displays correctly
   - Test location picker functionality

2. **End-to-End Testing**
   - Create shipment with map
   - Assign driver and vehicle
   - Update vehicle location
   - View tracking on map

3. **Performance Testing**
   - Test with multiple shipments
   - Verify query performance
   - Check index usage

---

**Last Updated**: February 8, 2026
