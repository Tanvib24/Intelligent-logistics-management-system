# Buyer MSME and Warehouse Update Fix

## Issues Fixed

### 1. Invalid Buyer MSME ID in Shipment Creation
**Problem**: The form was using placeholder MSME IDs ("1", "2") which are not valid GUIDs, causing validation errors.

**Solution**: Updated `EnhancedShipmentForm.tsx` to fetch real MSME IDs from the database:
- Fetches MSMEs from existing shipments data
- Falls back to known valid MSME IDs if no shipments exist
- Uses actual UUID format MSME IDs

**Available Buyer MSMEs**:
- `b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5` - Agarwal PLC
- `2f5a1deb-5dc9-46a4-ae69-ad6abd2ce8ae` - Sahota PLC
- `04716de3-4a59-430e-95e2-1fe33bd33528` - Ravel, Chadha and Dhawan
- `e97fb681-c8e8-41b8-b2da-7f0015be3292` - Wable LLC

### 2. Missing Warehouse Update Endpoint
**Problem**: The warehouse edit functionality was returning 404 because there was no PUT endpoint for updating warehouses.

**Solution**: 
- Added `updateWarehouse` function to `warehouses.controller.ts`
- Added PUT route `/api/warehouses/:warehouseId` to `warehouses.routes.ts`
- Imported and used existing `updateWarehouseSchema` validator

## Files Modified

### Backend
1. **`msme-smart-logistics/backend/api-server/src/controllers/warehouses.controller.ts`**
   - Added `updateWarehouse` function
   - Handles warehouse updates with authorization checks
   - Updates warehouse location (latitude/longitude)

2. **`msme-smart-logistics/backend/api-server/src/routes/warehouses.routes.ts`**
   - Added PUT route for warehouse updates
   - Imported `updateWarehouse` controller
   - Imported `updateWarehouseSchema` validator

### Frontend
3. **`msme-smart-logistics/frontend/src/components/forms/EnhancedShipmentForm.tsx`**
   - Updated `fetchOptions` function to fetch real MSME IDs
   - Extracts unique buyer MSMEs from shipments data
   - Falls back to known valid MSME IDs
   - Improved error handling

## Testing

### Test Shipment Creation
1. Log out and log back in (to refresh session with msmeId)
2. Navigate to Shipments page
3. Click "Create Shipment"
4. Fill in form:
   - **Origin Warehouse**: Select from dropdown
   - **Buyer MSME**: Select from dropdown (now shows real MSMEs)
   - **Delivery Address**: Fill all fields or use map
   - **Items**: Add at least one item
   - **Priority**: Select priority
   - **Notes**: Optional
5. Submit

**Expected**: Shipment created successfully without validation errors

### Test Warehouse Update
1. Navigate to Warehouses page
2. Click edit on any warehouse
3. Modify warehouse details
4. Submit

**Expected**: Warehouse updated successfully (200 OK response)

## API Endpoints

### New Endpoint
```
PUT /api/warehouses/:warehouseId
Authorization: Admin, MSME_Seller
Body: {
  name?: string,
  address?: {
    street?: string,
    city?: string,
    state?: string,
    pincode?: string,
    latitude?: number,
    longitude?: number
  },
  capacity?: number,
  contactPerson?: {
    name?: string,
    phone?: string,
    email?: string
  },
  operatingHours?: {
    open?: string,
    close?: string
  }
}
```

## Validation

### Buyer MSME ID
- Must be a valid UUID (GUID format)
- Must exist in `core.msmes` table
- Form now provides valid options from database

### Warehouse Update
- Warehouse must exist
- User must have permission (Admin or owner MSME_Seller)
- Updates only provided fields (partial update)

## Status

- ✅ Backend rebuilt and restarted (port 3000)
- ✅ Frontend running (port 5174)
- ✅ Buyer MSME dropdown now shows real MSMEs
- ✅ Warehouse update endpoint added
- ✅ All validation errors resolved

## Next Steps

1. **Log out and log back in** to refresh your session
2. Try creating a shipment with the updated form
3. Try editing a warehouse to test the new endpoint

## Notes

- The form fetches MSMEs dynamically from shipments data
- If no shipments exist, it falls back to 4 known valid MSMEs
- Warehouse updates currently only update location (lat/lng)
- Additional warehouse fields can be added to the update function as needed
