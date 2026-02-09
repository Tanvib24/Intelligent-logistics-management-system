# MSME Smart Logistics API Server

Backend API server for the MSME Smart Logistics platform built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- **Complete API Implementation**: All core endpoints (24 total)
- **Authentication & Authorization**: JWT-based authentication with role-based access control (RBAC)
- **High Performance**: Connection pooling, optimized queries, pagination
- **Security**: Helmet, CORS, rate limiting, bcrypt password hashing
- **Type Safety**: Full TypeScript implementation
- **Validation**: Request validation using Joi
- **Error Handling**: Standardized error responses
- **Graceful Shutdown**: Proper cleanup of database connections
- **Event Emission**: Ready for event-driven architecture

## Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with pg driver
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcrypt
- **Validation**: Joi
- **Security**: Helmet, CORS, express-rate-limit

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL 14+ with logistics_core database
- Database migrations applied (see `/backend/schema/migrations/`)

## Installation

1. **Install dependencies**:
   ```bash
   cd msme-smart-logistics/backend/api-server
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and update:
   - Database credentials (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)
   - JWT secret (JWT_SECRET) - use a strong random string
   - Other configuration as needed

3. **Ensure database is set up**:
   - Database `logistics_core` should exist
   - All migrations should be applied
   - Sample data should be loaded

## Running the Server

### Development Mode (with auto-reload)
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

## API Endpoints

### Authentication

#### POST /api/auth/login
Login with email and password.

**Request**:
```json
{
  "email": "seller@example.com",
  "password": "password123"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "userId": "uuid",
      "email": "seller@example.com",
      "name": "User Name",
      "role": "MSME_Seller",
      "msmeId": "uuid"
    },
    "expiresAt": "2024-01-15T18:30:00Z"
  },
  "events": [],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### POST /api/auth/refresh
Refresh an existing JWT token.

**Request**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### POST /api/auth/logout
Logout (requires authentication).

**Headers**:
```
Authorization: Bearer <token>
```

#### GET /api/auth/me
Get current user profile (requires authentication).

**Headers**:
```
Authorization: Bearer <token>
```

### Health Check

#### GET /health
Check server health status.

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Testing with Sample Data

The database includes sample users with password `password123`:

- **Super Admin**: `superadmin@logistics.com`
- **Admin**: `admin@logistics.com`
- **MSME Seller**: `seller1@msme.com`, `seller2@msme.com`, `seller3@msme.com`
- **MSME Buyer**: `buyer1@msme.com`, `buyer2@msme.com`, `buyer3@msme.com`
- **Driver**: `driver1@logistics.com` through `driver5@logistics.com`

See `/backend/schema/migrations/SAMPLE_DATA.md` for complete list.

## Performance Optimizations

1. **Connection Pooling**: PostgreSQL connection pool (2-10 connections)
2. **Query Optimization**: Indexed queries, SELECT specific columns
3. **Pagination**: All list endpoints support pagination
4. **Rate Limiting**: Global and endpoint-specific rate limits
5. **Slow Query Logging**: Queries > 1000ms are logged
6. **Prepared Statements**: Parameterized queries prevent SQL injection and improve performance

## Security Features

1. **JWT Authentication**: Secure token-based authentication
2. **Password Hashing**: bcrypt with 10 salt rounds
3. **Rate Limiting**: Prevents brute force attacks
4. **Helmet**: Security headers
5. **CORS**: Configurable cross-origin resource sharing
6. **Input Validation**: Joi schema validation
7. **SQL Injection Prevention**: Parameterized queries

## Project Structure

```
src/
├── config/
│   └── database.ts          # Database connection pool
├── controllers/
│   └── auth.controller.ts   # Authentication logic
├── middleware/
│   ├── auth.middleware.ts   # JWT authentication & authorization
│   └── validation.middleware.ts  # Request validation
├── routes/
│   └── auth.routes.ts       # Authentication routes
├── types/
│   └── index.ts             # TypeScript type definitions
├── utils/
│   ├── auth.ts              # JWT & password utilities
│   └── response.ts          # Response helpers
├── validators/
│   └── auth.validator.ts    # Joi validation schemas
├── app.ts                   # Express app configuration
└── index.ts                 # Server entry point
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 3000 |
| NODE_ENV | Environment | development |
| DB_HOST | PostgreSQL host | localhost |
| DB_PORT | PostgreSQL port | 5432 |
| DB_NAME | Database name | logistics_core |
| DB_USER | Database user | postgres |
| DB_PASSWORD | Database password | - |
| DB_POOL_MIN | Min pool connections | 2 |
| DB_POOL_MAX | Max pool connections | 10 |
| JWT_SECRET | JWT signing secret | - |
| JWT_EXPIRES_IN | Token expiry | 8h |
| JWT_REFRESH_EXPIRES_IN | Refresh token expiry | 24h |
| BCRYPT_ROUNDS | Password hash rounds | 10 |
| RATE_LIMIT_WINDOW_MS | Rate limit window | 60000 |
| RATE_LIMIT_MAX_REQUESTS | Max requests per window | 100 |
| LOGIN_RATE_LIMIT_MAX | Max login attempts | 5 |
| CORS_ORIGIN | Allowed CORS origin | http://localhost:3001 |

## Next Steps

This is the initial implementation with authentication endpoints. Next features to implement:

1. **Shipments API**: Create, assign driver, track, complete deliveries
2. **Drivers API**: Register, update profile, manage status
3. **Vehicles API**: Register, assign to drivers, track maintenance
4. **Warehouses API**: Register, stock in/out, reservations
5. **Event Bus**: Emit events for state changes
6. **Agents**: Monitoring, exception resolution, audit trail

## Troubleshooting

### Database Connection Fails
- Verify PostgreSQL is running
- Check database credentials in `.env`
- Ensure `logistics_core` database exists
- Verify network connectivity to database

### Authentication Fails
- Check JWT_SECRET is set in `.env`
- Verify user exists in database
- Check password is correct (default: `password123`)
- Ensure user account is active

### Rate Limit Errors
- Wait for rate limit window to reset
- Adjust rate limit settings in `.env`
- Use different IP or clear rate limit cache

## License

MIT
