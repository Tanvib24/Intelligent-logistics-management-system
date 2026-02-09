# Warehouses API

## Overview

The Warehouses API manages warehouse registration, configuration, and stock tracking operations. Warehouses are physical locations where MSMEs store inventory before shipment to buyers.

Each warehouse belongs to an MSME and tracks stock movements (in/out operations) for inventory management.

## Endpoints

### Endpoint: Register Warehouse

**Path**: `POST /api/warehouses`

**Allowed Roles**: Admin, MSME_Seller

**Description**: Registers a new warehouse for an MSME.

**Request Schema**:
```json
{
  "msmeId": "string (UUID, required)",
  "name": "string (required, max 200 characters)",
  "address": {
    "street": "string (required)",
    "city": "string (required)",
    "state": "string (required)",
    "pincode": "string (required, 6 digits)",
    "latitude": "number (optional)",
    "longitude": "number (optional)"
  },
  "capacity": {
    "totalArea": "number (optional, in square meters)",
    "storageType": "string (optional, e.g., cold_storage, dry_storage, mixed)"
  },
  "contactPerson": {
    "name": "string (required)",
    "phone": "string (required, 10 digits)",
    "email": "string (optional, valid email format)"
  },
  "operatingHours": {
    "openTime": "string (optional, HH:MM format)",
    "closeTime": "string (optional, HH:MM format)",
    "workingDays": "array of strings (optional, e.g., ['Monday', 'Tuesday', ...])"
  }
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "warehouseId": "string (UUID)",
    "msmeId": "string (UUID)",
    "name": "string",
    "address": { /* address object */ },
    "capacity": { /* capacity object */ },
    "contactPerson": { /* contact object */ },
    "operatingHours": { /* hours object */ },
    "status": "string (active)",
    "createdAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (warehouse registration is a configuration operation, not a business state change)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data (missing fields, invalid formats)
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only register warehouses for their own MSME
- **404 Not Found**: Referenced MSME not found
- **409 Conflict**: Warehouse with same name already exists for this MSME
- **500 Internal Server Error**: Server error during warehouse registration

**Example Request**:
```json
{
  "msmeId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "Bangalore Central Warehouse",
  "address": {
    "street": "45 Industrial Area, Phase 2",
    "city": "Bangalore",
    "state": "Karnataka",
    "pincode": "560058",
    "latitude": 12.9352,
    "longitude": 77.6245
  },
  "capacity": {
    "totalArea": 5000,
    "storageType": "dry_storage"
  },
  "contactPerson": {
    "name": "Suresh Kumar",
    "phone": "9876543210",
    "email": "suresh@warehouse.com"
  },
  "operatingHours": {
    "openTime": "08:00",
    "closeTime": "18:00",
    "workingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  }
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "msmeId": "660e8400-e29b-41d4-a716-446655440001",
    "name": "Bangalore Central Warehouse",
    "address": {
      "street": "45 Industrial Area, Phase 2",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560058",
      "latitude": 12.9352,
      "longitude": 77.6245
    },
    "capacity": {
      "totalArea": 5000,
      "storageType": "dry_storage"
    },
    "contactPerson": {
      "name": "Suresh Kumar",
      "phone": "9876543210",
      "email": "suresh@warehouse.com"
    },
    "operatingHours": {
      "openTime": "08:00",
      "closeTime": "18:00",
      "workingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    },
    "status": "active",
    "createdAt": "2024-01-15T09:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T09:00:00Z"
}
```

---

### Endpoint: Update Warehouse

**Path**: `PUT /api/warehouses/{warehouseId}`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Updates warehouse information (address, contact, operating hours, etc.).

**Request Schema**:
```json
{
  "name": "string (optional, max 200 characters)",
  "address": {
    "street": "string (optional)",
    "city": "string (optional)",
    "state": "string (optional)",
    "pincode": "string (optional, 6 digits)",
    "latitude": "number (optional)",
    "longitude": "number (optional)"
  },
  "capacity": {
    "totalArea": "number (optional)",
    "storageType": "string (optional)"
  },
  "contactPerson": {
    "name": "string (optional)",
    "phone": "string (optional, 10 digits)",
    "email": "string (optional)"
  },
  "operatingHours": {
    "openTime": "string (optional)",
    "closeTime": "string (optional)",
    "workingDays": "array of strings (optional)"
  },
  "status": "string (optional, values: active | inactive)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "warehouseId": "string (UUID)",
    "msmeId": "string (UUID)",
    "name": "string",
    "address": { /* address object */ },
    "capacity": { /* capacity object */ },
    "contactPerson": { /* contact object */ },
    "operatingHours": { /* hours object */ },
    "status": "string",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (configuration update)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only update their own warehouses
- **404 Not Found**: Warehouse not found
- **500 Internal Server Error**: Server error during update

---

### Endpoint: Record Stock In

**Path**: `POST /api/warehouses/{warehouseId}/stock-in`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Records incoming stock to the warehouse (stock received from suppliers or production).

**Request Schema**:
```json
{
  "productName": "string (required)",
  "quantity": "number (required, positive)",
  "unit": "string (required, e.g., kg, pieces, liters)",
  "batchNumber": "string (optional)",
  "supplierName": "string (optional)",
  "receivedDate": "string (ISO 8601 datetime, required)",
  "expiryDate": "string (ISO 8601 datetime, optional)",
  "notes": "string (optional, max 500 characters)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "stockMovementId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "productName": "string",
    "quantity": "number",
    "unit": "string",
    "movementType": "string (stock_in)",
    "batchNumber": "string",
    "supplierName": "string",
    "receivedDate": "string (ISO 8601 datetime)",
    "expiryDate": "string (ISO 8601 datetime)",
    "recordedBy": "string (userId)",
    "recordedAt": "string (ISO 8601 datetime)"
  },
  "events": ["StockInRecorded"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **StockInRecorded**: Emitted when stock is successfully recorded as received

**Error Scenarios**:
- **400 Bad Request**: Invalid request data (missing fields, negative quantity)
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only record stock for their own warehouses
- **404 Not Found**: Warehouse not found
- **500 Internal Server Error**: Server error during stock recording

**Example Request**:
```json
{
  "productName": "Basmati Rice",
  "quantity": 1000,
  "unit": "kg",
  "batchNumber": "BATCH-2024-001",
  "supplierName": "Punjab Rice Mills",
  "receivedDate": "2024-01-15T10:00:00Z",
  "expiryDate": "2025-01-15T00:00:00Z",
  "notes": "Premium quality, Grade A"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "stockMovementId": "dd0e8400-e29b-41d4-a716-446655440030",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "productName": "Basmati Rice",
    "quantity": 1000,
    "unit": "kg",
    "movementType": "stock_in",
    "batchNumber": "BATCH-2024-001",
    "supplierName": "Punjab Rice Mills",
    "receivedDate": "2024-01-15T10:00:00Z",
    "expiryDate": "2025-01-15T00:00:00Z",
    "recordedBy": "550e8400-e29b-41d4-a716-446655440000",
    "recordedAt": "2024-01-15T10:05:00Z"
  },
  "events": ["StockInRecorded"],
  "timestamp": "2024-01-15T10:05:00Z"
}
```

---

### Endpoint: Reserve Stock for Shipment

**Path**: `POST /api/warehouses/{warehouseId}/reserve-stock`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Reserves stock for an upcoming shipment, marking it as allocated but not yet dispatched.

**Request Schema**:
```json
{
  "shipmentId": "string (UUID, required)",
  "items": [
    {
      "productName": "string (required)",
      "quantity": "number (required, positive)",
      "unit": "string (required)"
    }
  ]
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "reservationId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "items": [ /* items array */ ],
    "reservedBy": "string (userId)",
    "reservedAt": "string (ISO 8601 datetime)",
    "status": "string (reserved)"
  },
  "events": ["StockReserved"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **StockReserved**: Emitted when stock is successfully reserved for a shipment

**Error Scenarios**:
- **400 Bad Request**: Invalid request data or insufficient stock
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only reserve stock from their own warehouses
- **404 Not Found**: Warehouse or shipment not found
- **409 Conflict**: Insufficient stock available for reservation
- **500 Internal Server Error**: Server error during reservation

**Example Request**:
```json
{
  "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
  "items": [
    {
      "productName": "Basmati Rice",
      "quantity": 50,
      "unit": "kg"
    }
  ]
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "reservationId": "ee0e8400-e29b-41d4-a716-446655440040",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "items": [
      {
        "productName": "Basmati Rice",
        "quantity": 50,
        "unit": "kg"
      }
    ],
    "reservedBy": "550e8400-e29b-41d4-a716-446655440000",
    "reservedAt": "2024-01-15T10:30:00Z",
    "status": "reserved"
  },
  "events": ["StockReserved"],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Endpoint: Approve Stock Out

**Path**: `POST /api/warehouses/{warehouseId}/stock-out`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Approves and records stock leaving the warehouse for shipment dispatch.

**Request Schema**:
```json
{
  "shipmentId": "string (UUID, required)",
  "reservationId": "string (UUID, optional - if stock was pre-reserved)",
  "items": [
    {
      "productName": "string (required)",
      "quantity": "number (required, positive)",
      "unit": "string (required)",
      "batchNumber": "string (optional)"
    }
  ],
  "dispatchedDate": "string (ISO 8601 datetime, required)",
  "notes": "string (optional, max 500 characters)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "stockMovementId": "string (UUID)",
    "warehouseId": "string (UUID)",
    "shipmentId": "string (UUID)",
    "items": [ /* items array */ ],
    "movementType": "string (stock_out)",
    "dispatchedDate": "string (ISO 8601 datetime)",
    "approvedBy": "string (userId)",
    "approvedAt": "string (ISO 8601 datetime)"
  },
  "events": ["StockOutApproved"],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**:
- **StockOutApproved**: Emitted when stock out is approved and recorded

**Error Scenarios**:
- **400 Bad Request**: Invalid request data or insufficient stock
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only approve stock out from their own warehouses
- **404 Not Found**: Warehouse, shipment, or reservation not found
- **409 Conflict**: Insufficient stock available or reservation mismatch
- **500 Internal Server Error**: Server error during stock out

**Example Request**:
```json
{
  "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
  "reservationId": "ee0e8400-e29b-41d4-a716-446655440040",
  "items": [
    {
      "productName": "Basmati Rice",
      "quantity": 50,
      "unit": "kg",
      "batchNumber": "BATCH-2024-001"
    }
  ],
  "dispatchedDate": "2024-01-15T11:00:00Z",
  "notes": "Loaded on truck TN-01-AB-1234"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "stockMovementId": "ff0e8400-e29b-41d4-a716-446655440050",
    "warehouseId": "880e8400-e29b-41d4-a716-446655440005",
    "shipmentId": "aa0e8400-e29b-41d4-a716-446655440010",
    "items": [
      {
        "productName": "Basmati Rice",
        "quantity": 50,
        "unit": "kg",
        "batchNumber": "BATCH-2024-001"
      }
    ],
    "movementType": "stock_out",
    "dispatchedDate": "2024-01-15T11:00:00Z",
    "approvedBy": "550e8400-e29b-41d4-a716-446655440000",
    "approvedAt": "2024-01-15T11:05:00Z"
  },
  "events": ["StockOutApproved"],
  "timestamp": "2024-01-15T11:05:00Z"
}
```

---

### Endpoint: Get Warehouse Details

**Path**: `GET /api/warehouses/{warehouseId}`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Retrieves detailed information about a specific warehouse.

**Request Schema**: No body required (warehouseId in URL path)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "warehouseId": "string (UUID)",
    "msmeId": "string (UUID)",
    "name": "string",
    "address": { /* address object */ },
    "capacity": { /* capacity object */ },
    "contactPerson": { /* contact object */ },
    "operatingHours": { /* hours object */ },
    "status": "string",
    "currentStock": [
      {
        "productName": "string",
        "totalQuantity": "number",
        "unit": "string",
        "reservedQuantity": "number",
        "availableQuantity": "number"
      }
    ],
    "createdAt": "string (ISO 8601 datetime)",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: MSME_Seller can only access their own warehouses
- **404 Not Found**: Warehouse not found
- **500 Internal Server Error**: Server error

---

### Endpoint: List Warehouses

**Path**: `GET /api/warehouses`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Retrieves a paginated list of warehouses with optional filtering.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 20, max: 100)
- `msmeId`: string (optional, filter by MSME)
- `status`: string (optional, filter by status: active | inactive)
- `city`: string (optional, filter by city)
- `state`: string (optional, filter by state)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "warehouses": [ /* array of warehouse objects */ ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number"
    }
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

### Endpoint: Get Stock Movement History

**Path**: `GET /api/warehouses/{warehouseId}/stock-movements`

**Allowed Roles**: Admin, MSME_Seller (own warehouses)

**Description**: Retrieves the history of all stock movements (in/out) for a warehouse.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 50, max: 200)
- `movementType`: string (optional, filter by: stock_in | stock_out)
- `productName`: string (optional, filter by product)
- `startDate`: string (optional, ISO 8601 datetime)
- `endDate`: string (optional, ISO 8601 datetime)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "movements": [
      {
        "stockMovementId": "string (UUID)",
        "warehouseId": "string (UUID)",
        "movementType": "string (stock_in | stock_out)",
        "productName": "string",
        "quantity": "number",
        "unit": "string",
        "batchNumber": "string",
        "shipmentId": "string (UUID, for stock_out)",
        "supplierName": "string (for stock_in)",
        "recordedBy": "string (userId)",
        "recordedAt": "string (ISO 8601 datetime)"
      }
    ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number"
    }
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

## Business Rules

### Warehouse Registration Rules

1. **MSME Ownership**: Warehouse must be associated with a valid MSME
2. **Unique Names**: Warehouse names must be unique within an MSME
3. **Address Validation**: All address fields are required except coordinates
4. **Contact Validation**: Contact person name and phone are mandatory

### Stock In Rules

1. **Positive Quantity**: Quantity must be greater than zero
2. **Date Validation**: Received date cannot be in the future
3. **Expiry Validation**: If provided, expiry date must be after received date
4. **Unit Consistency**: Unit must be standard (kg, pieces, liters, etc.)

### Stock Reservation Rules

1. **Availability Check**: Cannot reserve more stock than available
2. **Shipment Validation**: Shipment must exist and be in valid status
3. **Warehouse Match**: Shipment's warehouse must match reservation warehouse
4. **Duplicate Prevention**: Cannot reserve stock twice for same shipment

### Stock Out Rules

1. **Reservation Match**: If reservation provided, items must match reservation
2. **Availability Check**: Cannot dispatch more stock than available (including reserved)
3. **Shipment Status**: Shipment must be in valid status for dispatch
4. **Batch Tracking**: If batch numbers used, must match stock in records

### Stock Calculation Rules

1. **Total Stock**: Sum of all stock_in quantities minus stock_out quantities
2. **Reserved Stock**: Stock allocated to shipments but not yet dispatched
3. **Available Stock**: Total stock minus reserved stock
4. **Low Stock Alert**: If available stock falls below reorder level (future enhancement)

## Event Mappings

| Endpoint | Events Emitted |
|----------|----------------|
| POST /api/warehouses/{id}/stock-in | StockInRecorded |
| POST /api/warehouses/{id}/reserve-stock | StockReserved |
| POST /api/warehouses/{id}/stock-out | StockOutApproved |

## Phase-1 Scope

**Included**:
- Warehouse registration and management
- Basic stock in/out tracking
- Stock reservation for shipments
- Stock movement history
- Current stock visibility

**Excluded** (Future Enhancements):
- Automated reorder point alerts
- Predictive stock level forecasting
- Multi-warehouse stock transfer optimization
- Barcode/RFID integration
- Warehouse capacity optimization
- Automated stock reconciliation
- Real-time stock level dashboards with analytics
