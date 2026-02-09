# API Architecture

## Overview

The API layer provides RESTful endpoints for mutating system state in the MSME Smart Logistics platform. All APIs follow event-driven architecture principles: they mutate state in the database and emit events to the event bus for agent consumption.

**Core Principle**: APIs are the only components that write to the database. Agents react to events but never write directly to the database.

## Architecture Principles

### 1. Event-Driven State Mutations
- Every state-changing API operation emits one or more events
- Events are published to the event bus after successful database writes
- Agents subscribe to events and react asynchronously
- This ensures loose coupling and auditability

### 2. Role-Based Access Control (RBAC)
- Every endpoint specifies which roles can access it
- JWT tokens contain role claims
- Authorization checks happen before request processing
- Five roles: Super_Admin, Admin, MSME_Seller, MSME_Buyer, Driver

### 3. RESTful Conventions
- Use standard HTTP methods (GET, POST, PUT, DELETE)
- Use meaningful resource paths
- Return appropriate HTTP status codes
- Use JSON for request and response bodies

### 4. Stateless Operations
- Each API request is independent
- Authentication via JWT tokens (no server-side sessions)
- All necessary context passed in request

## API Categories

### Authentication APIs (`/backend/api/auth.md`)
- User login and authentication
- Token generation and refresh
- Role-based authorization

### Shipments APIs (`/backend/api/shipments.md`)
- Shipment creation and lifecycle management
- Driver assignment
- Delivery tracking and completion
- Exception handling

### Warehouses APIs (`/backend/api/warehouses.md`)
- Warehouse registration and management
- Stock tracking (in/out operations)
- Warehouse-level inventory visibility

### Drivers APIs (`/backend/api/drivers.md`)
- Driver registration and profile management
- Driver assignment to shipments
- Driver status updates
- Location tracking

### Vehicles APIs (`/backend/api/vehicles.md`)
- Vehicle registration and management
- Vehicle assignment to drivers
- Vehicle maintenance tracking

## Common Request/Response Patterns

### Standard Request Format

All API requests follow this structure:

```json
{
  "headers": {
    "Authorization": "Bearer <JWT_TOKEN>",
    "Content-Type": "application/json"
  },
  "body": {
    // Request-specific fields
  }
}
```

### Standard Success Response Format

```json
{
  "success": true,
  "data": {
    // Response-specific data
  },
  "events": ["EventType1", "EventType2"],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Standard Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      // Optional additional context
    }
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Common HTTP Status Codes

- **200 OK**: Successful GET request
- **201 Created**: Successful POST request creating a resource
- **204 No Content**: Successful DELETE request
- **400 Bad Request**: Invalid request data or validation failure
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Valid token but insufficient permissions for the role
- **404 Not Found**: Requested resource does not exist
- **409 Conflict**: Request conflicts with current state (e.g., duplicate resource)
- **500 Internal Server Error**: Unexpected server error

## Authentication Flow

### Login Process
1. Client sends credentials to `POST /api/auth/login`
2. Server validates credentials against database
3. Server generates JWT token with user ID and role claims
4. Server returns token and user profile
5. Client includes token in `Authorization` header for subsequent requests

### Token Structure
```json
{
  "userId": "uuid",
  "role": "MSME_Seller",
  "msmeId": "uuid",
  "exp": 1234567890
}
```

### Authorization Check
1. Extract JWT token from `Authorization` header
2. Verify token signature and expiration
3. Extract role from token claims
4. Check if role is in endpoint's allowed roles list
5. Reject request if role not allowed (403 Forbidden)

## Event Emission Pattern

After successful state mutation:

1. **Database Write**: API writes to database tables (msmes, warehouses, vehicles, drivers, shipments)
2. **Event Construction**: API constructs event payload with:
   - Event type (from events.md catalog)
   - Timestamp
   - Actor (user ID and role)
   - Payload (relevant entity data)
3. **Event Publication**: API publishes event to event bus
4. **Response**: API returns success response including list of emitted events

Example:
```javascript
// Pseudo-code for API endpoint
async function createShipment(request) {
  // 1. Validate request
  validateRequest(request);
  
  // 2. Check authorization
  checkRole(request.user.role, ['Admin', 'MSME_Seller']);
  
  // 3. Write to database
  const shipment = await db.shipments.create(request.body);
  
  // 4. Emit event
  await eventBus.publish({
    eventType: 'ShipmentCreated',
    timestamp: new Date().toISOString(),
    actor: {
      userId: request.user.id,
      role: request.user.role
    },
    payload: shipment
  });
  
  // 5. Return response
  return {
    success: true,
    data: shipment,
    events: ['ShipmentCreated']
  };
}
```

## Phase-1 Scope Constraints

**Included in Phase-1**:
- Basic CRUD operations for core entities
- Role-based access control
- Event emission for state changes
- Deterministic business logic

**Excluded from Phase-1** (Future Enhancements):
- Advanced AI/ML features
- Predictive analytics
- Automated route optimization
- Real-time recommendations
- Complex pricing algorithms

All Phase-1 APIs implement deterministic, rule-based logic only.

## Error Handling

### Validation Errors (400)
- Missing required fields
- Invalid field formats
- Business rule violations

### Authentication Errors (401)
- Missing Authorization header
- Invalid or expired JWT token
- Token signature verification failure

### Authorization Errors (403)
- Valid token but role not in allowed list
- User attempting to access resources outside their scope

### Not Found Errors (404)
- Referenced entity does not exist
- Invalid resource ID

### Conflict Errors (409)
- Duplicate resource creation
- State transition not allowed
- Concurrent modification conflict

### Server Errors (500)
- Database connection failures
- Event bus publication failures
- Unexpected exceptions

## API Documentation Structure

Each API contract document includes:

1. **Overview**: Purpose and scope of the API category
2. **Endpoints**: Detailed specification for each endpoint
   - Path and HTTP method
   - Description
   - Allowed roles
   - Request schema
   - Response schema
   - Events emitted
   - Error scenarios
   - Example request/response
3. **Business Rules**: Domain-specific validation and logic
4. **Event Mappings**: Which events are emitted by which endpoints

## Cross-Cutting Concerns

### Audit Trail
- All API requests are logged with timestamp, actor, action, and affected entities
- Audit logs are immutable and append-only
- Audit Agent consumes all events to maintain audit trail

### Idempotency
- POST requests that create resources should be idempotent where possible
- Use idempotency keys for critical operations
- Return existing resource if duplicate creation attempted

### Rate Limiting
- APIs should implement rate limiting per user/role
- Return 429 Too Many Requests when limit exceeded
- Include retry-after header in response

### Pagination
- List endpoints should support pagination
- Use query parameters: `?page=1&limit=20`
- Return pagination metadata in response

## Security Best Practices

1. **Least Privilege**: Users only access endpoints necessary for their role
2. **Input Validation**: Validate all request data before processing
3. **SQL Injection Prevention**: Use parameterized queries
4. **XSS Prevention**: Sanitize output data
5. **HTTPS Only**: All API traffic over encrypted connections
6. **Token Expiration**: JWT tokens expire after reasonable time period
7. **Sensitive Data**: Never log passwords or tokens

## Testing Strategy

### Unit Tests
- Test individual endpoint handlers
- Mock database and event bus
- Verify request validation
- Verify authorization checks
- Verify event emission

### Integration Tests
- Test complete request/response cycle
- Use test database
- Verify database writes
- Verify event publication
- Test error scenarios

### Contract Tests
- Verify API contracts match documentation
- Test request/response schemas
- Ensure backward compatibility
