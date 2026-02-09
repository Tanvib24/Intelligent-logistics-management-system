# Authentication API

## Overview

The Authentication API provides endpoints for user authentication, authorization, and session management. It implements JWT-based authentication with role-based access control (RBAC).

All users must authenticate to receive a JWT token, which is then used to authorize access to other API endpoints based on their assigned role.

## Endpoints

### Endpoint: User Login

**Path**: `POST /api/auth/login`

**Allowed Roles**: None (public endpoint)

**Description**: Authenticates a user with credentials and returns a JWT token with role claims.

**Request Schema**:
```json
{
  "email": "string (required, valid email format)",
  "password": "string (required, min 8 characters)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "token": "string (JWT token)",
    "user": {
      "userId": "string (UUID)",
      "email": "string",
      "name": "string",
      "role": "string (Super_Admin | Admin | MSME_Seller | MSME_Buyer | Driver)",
      "msmeId": "string (UUID, present for MSME_Seller and MSME_Buyer)",
      "driverId": "string (UUID, present for Driver role)"
    },
    "expiresAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (authentication is a read operation)

**Error Scenarios**:
- **400 Bad Request**: Missing or invalid email/password format
  ```json
  {
    "success": false,
    "error": {
      "code": "INVALID_REQUEST",
      "message": "Email and password are required"
    }
  }
  ```
- **401 Unauthorized**: Invalid credentials
  ```json
  {
    "success": false,
    "error": {
      "code": "INVALID_CREDENTIALS",
      "message": "Email or password is incorrect"
    }
  }
  ```
- **500 Internal Server Error**: Server error during authentication

**Example Request**:
```json
{
  "email": "seller@example.com",
  "password": "SecurePass123"
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "userId": "550e8400-e29b-41d4-a716-446655440000",
      "email": "seller@example.com",
      "name": "Rajesh Kumar",
      "role": "MSME_Seller",
      "msmeId": "660e8400-e29b-41d4-a716-446655440001"
    },
    "expiresAt": "2024-01-15T18:30:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Endpoint: Token Refresh

**Path**: `POST /api/auth/refresh`

**Allowed Roles**: All authenticated users

**Description**: Refreshes an existing JWT token before it expires, extending the session.

**Request Schema**:
```json
{
  "token": "string (required, current JWT token)"
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "token": "string (new JWT token)",
    "expiresAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None

**Error Scenarios**:
- **400 Bad Request**: Missing token
- **401 Unauthorized**: Invalid or expired token
- **500 Internal Server Error**: Server error during token refresh

**Example Request**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.new_token...",
    "expiresAt": "2024-01-15T20:30:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T12:30:00Z"
}
```

---

### Endpoint: User Logout

**Path**: `POST /api/auth/logout`

**Allowed Roles**: All authenticated users

**Description**: Invalidates the current JWT token (adds to blacklist) and ends the user session.

**Request Schema**:
```json
{
  // No body required, token from Authorization header
}
```

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "message": "Successfully logged out"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid token
- **500 Internal Server Error**: Server error during logout

**Example Request**:
```http
POST /api/auth/logout
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "message": "Successfully logged out"
  },
  "events": [],
  "timestamp": "2024-01-15T16:30:00Z"
}
```

---

### Endpoint: Get Current User Profile

**Path**: `GET /api/auth/me`

**Allowed Roles**: All authenticated users

**Description**: Returns the profile information for the currently authenticated user.

**Request Schema**: No body required (user identified from JWT token)

**Response Schema**:
```json
{
  "success": true,
  "data": {
    "userId": "string (UUID)",
    "email": "string",
    "name": "string",
    "role": "string",
    "msmeId": "string (UUID, optional)",
    "driverId": "string (UUID, optional)",
    "createdAt": "string (ISO 8601 datetime)",
    "lastLoginAt": "string (ISO 8601 datetime)"
  },
  "events": [],
  "timestamp": "string (ISO 8601 datetime)"
}
```

**Events Emitted**: None (read operation)

**Error Scenarios**:
- **401 Unauthorized**: Missing or invalid token
- **404 Not Found**: User not found in database
- **500 Internal Server Error**: Server error

**Example Request**:
```http
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "driver@example.com",
    "name": "Amit Singh",
    "role": "Driver",
    "driverId": "770e8400-e29b-41d4-a716-446655440003",
    "createdAt": "2024-01-01T08:00:00Z",
    "lastLoginAt": "2024-01-15T10:30:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T10:35:00Z"
}
```

---

## JWT Token Structure

The JWT token contains the following claims:

```json
{
  "userId": "string (UUID)",
  "email": "string",
  "role": "string (Super_Admin | Admin | MSME_Seller | MSME_Buyer | Driver)",
  "msmeId": "string (UUID, optional - present for MSME_Seller and MSME_Buyer)",
  "driverId": "string (UUID, optional - present for Driver)",
  "iat": "number (issued at timestamp)",
  "exp": "number (expiration timestamp)"
}
```

**Token Expiration**: Tokens expire after 8 hours by default. Use the refresh endpoint to extend the session.

**Token Signing**: Tokens are signed using HS256 algorithm with a secret key stored securely on the server.

## Business Rules

### Authentication Rules

1. **Password Requirements**:
   - Minimum 8 characters
   - Must contain at least one uppercase letter
   - Must contain at least one lowercase letter
   - Must contain at least one number

2. **Account Lockout**:
   - After 5 failed login attempts, account is locked for 15 minutes
   - Admin can manually unlock accounts

3. **Token Expiration**:
   - Tokens expire after 8 hours
   - Refresh tokens can extend session up to 24 hours
   - After 24 hours, user must re-authenticate

4. **Role Assignment**:
   - Users are assigned exactly one role
   - Role cannot be changed via API (requires database admin)
   - Role determines which endpoints user can access

### Authorization Rules

1. **Role-Based Access**:
   - Each endpoint specifies allowed roles
   - Request rejected if user's role not in allowed list
   - Super_Admin has access to all endpoints

2. **Resource Scoping**:
   - MSME_Seller can only access their own MSME's data
   - MSME_Buyer can only access their own orders and shipments
   - Driver can only access their assigned shipments
   - Admin can access all operational data

3. **Token Validation**:
   - Token signature must be valid
   - Token must not be expired
   - Token must not be blacklisted (after logout)

## Security Considerations

1. **Password Storage**: Passwords are hashed using bcrypt with salt rounds of 10
2. **Token Blacklist**: Logged-out tokens are added to Redis blacklist with TTL matching token expiration
3. **HTTPS Only**: All authentication endpoints must be accessed over HTTPS
4. **Rate Limiting**: Login endpoint limited to 5 attempts per minute per IP
5. **Audit Logging**: All authentication attempts (success and failure) are logged for security monitoring

## Event Mappings

Authentication APIs do not emit events as they are read-only operations (authentication checks) or session management operations that don't change business state.

For audit purposes, authentication attempts are logged directly to the audit system but do not flow through the event bus.

## Phase-1 Scope

**Included**:
- Basic username/password authentication
- JWT token generation and validation
- Role-based authorization
- Token refresh and logout

**Excluded** (Future Enhancements):
- Multi-factor authentication (MFA)
- OAuth/SSO integration
- Biometric authentication
- Password reset via email
- Social login (Google, Facebook, etc.)
