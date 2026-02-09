# Vehicles API

## Overview

The Vehicles API manages vehicle registration, assignment to drivers, and maintenance tracking. Vehicles are the physical assets used for transporting goods during shipment deliveries.

Each vehicle can be assigned to one driver and used for one active shipment at a time.

## Endpoints

### Endpoint: Register Vehicle

**Path**: `POST /api/vehicles`

**Allowed Roles**: Admin

**Description**: Registers a new vehicle in the system with registration and specification details.

**Request Schema**:
```json
{
  "vehicleNumber": "string (required, unique, format: XX-00-XX-0000)",
  "vehicleType": "string (required, values: mini_truck | light_truck | medium_truck | heavy_truck | trailer)",
  "make": "string (required, e.g., Tata, Ashok Leyland, Mahindra)",
  "model": "string (required)",
  "year": "number (required, 4 digits)",
  "capacity": {
    "weight": "number (required, in kg)",
    "volume": "number (optional, in cubic meters)"
  },
  "registrationExpiry": "string (ISO 8601 datetime, required)",
  "insuranceExpiry": "string (ISO 8601 datetime, required)",
  "pucExpiry": "string (ISO 8601 datetime, required - Pollution Under Control)",
  "fuelType": "string (optional, values: diesel | petrol | cng | electric)",
  "driverId": "string (UUID, optional - can be assigned later)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "vehicleNumber": "string",
    "vehicleType": "string",
    "make": "string",
    "model": "string",
    "year": "number",
    "capacity": { /* capacity object */ },
    "registrationExpiry": "string (ISO 8601 datetime)",
    "insuranceExpiry": "string (ISO 8601 datetime)",
    "pucExpiry": "string (ISO 8601 datetime)",
    "fuelType": "string",
    "driverId": "string (UUID, optional)",
    "status": "string (available)",
    "createdAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (vehicle registration is a configuration operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data (missing fields, invalid formats, invalid vehicle number format)
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can register vehicles
- **409 Conflict**: Vehicle number already exists
- **500 Internal Server Error**: Server error during vehicle registration

**Example Request**:
```json
{
  "vehicleNumber": "KA-01-AB-1234",
  "vehicleType": "medium_truck",
  "make": "Tata",
  "model": "LPT 1613",
  "year": 2022,
  "capacity": {
    "weight": 8000,
    "volume": 25
  },
  "registrationExpiry": "2027-06-30T00:00:00Z",
  "insuranceExpiry": "2025-06-30T00:00:00Z",
  "pucExpiry": "2024-12-31T00:00:00Z",
  "fuelType": "diesel",
  "driverId": "770e8400-e29b-41d4-a716-446655440003"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "vehicleNumber": "KA-01-AB-1234",
    "vehicleType": "medium_truck",
    "make": "Tata",
    "model": "LPT 1613",
    "year": 2022,
    "capacity": {
      "weight": 8000,
      "volume": 25
    },
    "registrationExpiry": "2027-06-30T00:00:00Z",
    "insuranceExpiry": "2025-06-30T00:00:00Z",
    "pucExpiry": "2024-12-31T00:00:00Z",
    "fuelType": "diesel",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "status": "available",
    "createdAt": "2024-01-15T08:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T08:00:00Z"
}
```

---

### Endpoint: Update Vehicle

**Path**: `PUT /api/vehicles/{vehicleId}`

**Allowed Roles**: Admin

**Description**: Updates vehicle information (specifications, expiry dates, driver assignment, etc.).

**Request Schema**:
```json
{
  "vehicleNumber": "string (optional)",
  "vehicleType": "string (optional)",
  "make": "string (optional)",
  "model": "string (optional)",
  "year": "number (optional)",
  "capacity": {
    "weight": "number (optional)",
    "volume": "number (optional)"
  },
  "registrationExpiry": "string (ISO 8601 datetime, optional)",
  "insuranceExpiry": "string (ISO 8601 datetime, optional)",
  "pucExpiry": "string (ISO 8601 datetime, optional)",
  "fuelType": "string (optional)",
  "driverId": "string (UUID, optional - null to unassign)",
  "status": "string (optional, values: available | in_use | maintenance | inactive)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "vehicleNumber": "string",
    "vehicleType": "string",
    "make": "string",
    "model": "string",
    "year": "number",
    "capacity": { /* capacity object */ },
    "registrationExpiry": "string (ISO 8601 datetime)",
    "insuranceExpiry": "string (ISO 8601 datetime)",
    "pucExpiry": "string (ISO 8601 datetime)",
    "fuelType": "string",
    "driverId": "string (UUID)",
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
- **403 Forbidden**: Only Admin can update vehicles
- **404 Not Found**: Vehicle not found
- **409 Conflict**: Vehicle number already exists for another vehicle, or vehicle in use cannot be reassigned
- **500 Internal Server Error**: Server error during update

---

### Endpoint: Assign Driver to Vehicle

**Path**: `POST /api/vehicles/{vehicleId}/assign-driver`

**Allowed Roles**: Admin

**Description**: Assigns a driver to a vehicle for delivery operations.

**Request Schema**:
```json
{
  "driverId": "string (UUID, required)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "driverId": "string (UUID)",
    "assignedAt": "string (ISO 8601 datetime)",
    "assignedBy": "string (userId)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (configuration operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid driver ID
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can assign drivers
- **404 Not Found**: Vehicle or driver not found
- **409 Conflict**: Vehicle already assigned to another driver, or driver already assigned to another vehicle
- **500 Internal Server Error**: Server error during assignment

**Example Request**:
```json
{
  "driverId": "770e8400-e29b-41d4-a716-446655440003"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "assignedAt": "2024-01-15T09:00:00Z",
    "assignedBy": "admin-user-id"
  },
  "events": [],
  "timestamp": "2024-01-15T09:00:00Z"
}
```

---

### Endpoint: Unassign Driver from Vehicle

**Path**: `POST /api/vehicles/{vehicleId}/unassign-driver`

**Allowed Roles**: Admin

**Description**: Removes driver assignment from a vehicle.

**Request Schema**: No body required

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "message": "Driver unassigned successfully",
    "unassignedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can unassign drivers
- **404 Not Found**: Vehicle not found
- **409 Conflict**: Cannot unassign driver while vehicle is on active shipment
- **500 Internal Server Error**: Server error during unassignment

---

### Endpoint: Update Vehicle Status

**Path**: `POST /api/vehicles/{vehicleId}/status`

**Allowed Roles**: Admin

**Description**: Updates the vehicle's operational status (available, in_use, maintenance, inactive).

**Request Schema**:
```json
{
  "status": "string (required, values: available | in_use | maintenance | inactive)",
  "reason": "string (optional, required for maintenance/inactive, max 500 characters)",
  "expectedAvailableAt": "string (ISO 8601 datetime, optional - for maintenance)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "status": "string",
    "reason": "string",
    "expectedAvailableAt": "string (ISO 8601 datetime)",
    "updatedBy": "string (userId)",
    "updatedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None

**Error Scenarios**:
- **400 Bad Request**: Invalid status value or missing reason
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can update vehicle status
- **404 Not Found**: Vehicle not found
- **409 Conflict**: Cannot change status while on active shipment (except to maintenance for emergencies)
- **500 Internal Server Error**: Server error during status update

**Example Request**:
```json
{
  "status": "maintenance",
  "reason": "Scheduled engine service",
  "expectedAvailableAt": "2024-01-17T08:00:00Z"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "status": "maintenance",
    "reason": "Scheduled engine service",
    "expectedAvailableAt": "2024-01-17T08:00:00Z",
    "updatedBy": "admin-user-id",
    "updatedAt": "2024-01-15T16:00:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T16:00:00Z"
}
```

---

### Endpoint: Record Maintenance

**Path**: `POST /api/vehicles/{vehicleId}/maintenance`

**Allowed Roles**: Admin

**Description**: Records a maintenance activity for the vehicle (service, repair, inspection).

**Request Schema**:
```json
{
  "maintenanceType": "string (required, values: service | repair | inspection | other)",
  "description": "string (required, max 1000 characters)",
  "cost": "number (optional, in INR)",
  "performedBy": "string (optional, service center name)",
  "performedAt": "string (ISO 8601 datetime, required)",
  "nextServiceDue": "string (ISO 8601 datetime, optional)",
  "odometer": "number (optional, in kilometers)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "maintenanceId": "string (UUID)",
    "vehicleId": "string (UUID)",
    "maintenanceType": "string",
    "description": "string",
    "cost": "number",
    "performedBy": "string",
    "performedAt": "string (ISO 8601 datetime)",
    "nextServiceDue": "string (ISO 8601 datetime)",
    "odometer": "number",
    "recordedBy": "string (userId)",
    "recordedAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (maintenance tracking is a configuration operation)

**Error Scenarios**:
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Only Admin can record maintenance
- **404 Not Found**: Vehicle not found
- **500 Internal Server Error**: Server error during maintenance recording

**Example Request**:
```json
{
  "maintenanceType": "service",
  "description": "Regular 10,000 km service - oil change, filter replacement, brake check",
  "cost": 5000,
  "performedBy": "Tata Motors Service Center",
  "performedAt": "2024-01-15T10:00:00Z",
  "nextServiceDue": "2024-04-15T00:00:00Z",
  "odometer": 10000
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "maintenanceId": "gg0e8400-e29b-41d4-a716-446655440060",
    "vehicleId": "bb0e8400-e29b-41d4-a716-446655440008",
    "maintenanceType": "service",
    "description": "Regular 10,000 km service - oil change, filter replacement, brake check",
    "cost": 5000,
    "performedBy": "Tata Motors Service Center",
    "performedAt": "2024-01-15T10:00:00Z",
    "nextServiceDue": "2024-04-15T00:00:00Z",
    "odometer": 10000,
    "recordedBy": "admin-user-id",
    "recordedAt": "2024-01-15T10:30:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Endpoint: Get Vehicle Details

**Path**: `GET /api/vehicles/{vehicleId}`

**Allowed Roles**: Admin, Driver (assigned vehicle only)

**Description**: Retrieves detailed information about a specific vehicle.

**Request Schema**: No body required (vehicleId in URL path)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicleId": "string (UUID)",
    "vehicleNumber": "string",
    "vehicleType": "string",
    "make": "string",
    "model": "string",
    "year": "number",
    "capacity": { /* capacity object */ },
    "registrationExpiry": "string (ISO 8601 datetime)",
    "insuranceExpiry": "string (ISO 8601 datetime)",
    "pucExpiry": "string (ISO 8601 datetime)",
    "fuelType": "string",
    "driverId": "string (UUID)",
    "driverName": "string",
    "status": "string",
    "currentShipmentId": "string (UUID, optional - if on active delivery)",
    "totalDeliveries": "number",
    "totalDistanceTraveled": "number (in kilometers)",
    "lastMaintenanceDate": "string (ISO 8601 datetime, optional)",
    "nextServiceDue": "string (ISO 8601 datetime, optional)",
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
- **403 Forbidden**: Driver can only access their assigned vehicle
- **404 Not Found**: Vehicle not found
- **500 Internal Server Error**: Server error

---

### Endpoint: List Vehicles

**Path**: `GET /api/vehicles`

**Allowed Roles**: Admin

**Description**: Retrieves a paginated list of all vehicles with optional filtering.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 20, max: 100)
- `status`: string (optional, filter by status)
- `vehicleType`: string (optional, filter by vehicle type)
- `driverId`: string (optional, filter by assigned driver)
- `make`: string (optional, filter by make)
- `expiringInsurance`: boolean (optional, filter vehicles with insurance expiring in next 30 days)
- `expiringRegistration`: boolean (optional, filter vehicles with registration expiring in next 30 days)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicles": [ /* array of vehicle objects */ ],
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

### Endpoint: Get Available Vehicles

**Path**: `GET /api/vehicles/available`

**Allowed Roles**: Admin

**Description**: Retrieves a list of vehicles currently available for shipment assignment.

**Query Parameters**:
- `vehicleType`: string (optional, filter by vehicle type)
- `minCapacity`: number (optional, minimum weight capacity in kg)
- `fuelType`: string (optional, filter by fuel type)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "vehicles": [
      {
        "vehicleId": "string (UUID)",
        "vehicleNumber": "string",
        "vehicleType": "string",
        "make": "string",
        "model": "string",
        "capacity": { /* capacity object */ },
        "driverId": "string (UUID)",
        "driverName": "string",
        "fuelType": "string",
        "totalDeliveries": "number"
      }
    ]
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

### Endpoint: Get Vehicle Maintenance History

**Path**: `GET /api/vehicles/{vehicleId}/maintenance-history`

**Allowed Roles**: Admin

**Description**: Retrieves the complete maintenance history for a vehicle.

**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 50, max: 200)
- `maintenanceType`: string (optional, filter by type)
- `startDate`: string (optional, ISO 8601 datetime)
- `endDate`: string (optional, ISO 8601 datetime)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "maintenanceRecords": [
      {
        "maintenanceId": "string (UUID)",
        "maintenanceType": "string",
        "description": "string",
        "cost": "number",
        "performedBy": "string",
        "performedAt": "string (ISO 8601 datetime)",
        "odometer": "number"
      }
    ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number"
    },
    "summary": {
      "totalMaintenanceCost": "number",
      "lastServiceDate": "string (ISO 8601 datetime)",
      "nextServiceDue": "string (ISO 8601 datetime)",
      "averageServiceInterval": "number (in days)"
    }
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

---

## Vehicle Status Lifecycle

Vehicles progress through the following statuses:

1. **available**: Vehicle is available for shipment assignment
2. **in_use**: Vehicle is currently on an active delivery (automatically set when assigned to shipment)
3. **maintenance**: Vehicle is undergoing maintenance or repair
4. **inactive**: Vehicle decommissioned or out of service

## Business Rules

### Vehicle Registration Rules

1. **Unique Vehicle Number**: Vehicle number must be unique across all vehicles
2. **Valid Format**: Vehicle number must follow Indian format (XX-00-XX-0000)
3. **Expiry Validation**: Registration, insurance, and PUC must not be expired at registration time
4. **Capacity Validation**: Weight capacity must be positive and realistic for vehicle type
5. **Year Validation**: Vehicle year must not be in the future

### Driver Assignment Rules

1. **Single Assignment**: Vehicle can only be assigned to one driver at a time
2. **Driver Availability**: Driver must not be assigned to another vehicle
3. **License Match**: Driver's license type must be appropriate for vehicle type
4. **Active Status**: Vehicle must be in 'available' status for assignment

### Status Update Rules

1. **Status Transitions**:
   - available → in_use (automatic when assigned to shipment)
   - in_use → available (automatic when delivery completed)
   - available ↔ maintenance (manual by admin)
   - any → inactive (admin only)

2. **Reason Required**: Reason mandatory for maintenance and inactive statuses

3. **Emergency Override**: Admin can mark vehicle as maintenance even during active delivery (for breakdowns)

### Maintenance Recording Rules

1. **Date Validation**: Maintenance date cannot be in the future
2. **Cost Validation**: If provided, cost must be non-negative
3. **Odometer Validation**: Odometer reading must be greater than previous reading
4. **Service Scheduling**: Next service due date must be after maintenance date

### Expiry Alert Rules

1. **Insurance Alert**: Alert when insurance expires within 30 days
2. **Registration Alert**: Alert when registration expires within 30 days
3. **PUC Alert**: Alert when PUC expires within 15 days
4. **Service Alert**: Alert when next service due date is within 7 days

## Event Mappings

Vehicle APIs do not emit business events as they primarily handle configuration and maintenance tracking. Vehicle-related events are emitted by Shipment APIs when vehicles are used in deliveries.

## Security Considerations

1. **Admin-Only Operations**: All vehicle management operations restricted to Admin role
2. **Driver Access**: Drivers can only view their assigned vehicle details
3. **Maintenance Privacy**: Maintenance costs and details only visible to Admin
4. **Document Verification**: Registration, insurance, and PUC documents should be verified before vehicle activation

## Phase-1 Scope

**Included**:
- Vehicle registration and profile management
- Driver assignment to vehicles
- Status tracking and availability management
- Maintenance recording and history
- Expiry tracking (registration, insurance, PUC)
- Basic utilization metrics

**Excluded** (Future Enhancements):
- Automated maintenance scheduling based on usage
- Fuel consumption tracking and analytics
- GPS device integration for real-time tracking
- Vehicle performance analytics
- Predictive maintenance using ML
- Automated expiry renewal reminders
- Vehicle utilization optimization
- Fleet management dashboards
- Integration with third-party telematics systems
