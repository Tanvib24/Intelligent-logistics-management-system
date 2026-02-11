# Supabase Authentication Guide

## ✅ Migration Complete!

Your application now uses **Supabase Auth** with role-based authentication. Each role has its own dedicated login endpoint.

## Authentication Endpoints

### 1. Register (Public)
```
POST /api/auth/register
```

**Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "msme_seller"  // Options: admin, msme_seller, msme_buyer, driver
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "MSME_Seller"
  },
  "session": {
    "access_token": "eyJhbGc...",
    "refresh_token": "v1.MR5...",
    "expires_at": 1234567890
  }
}
```

### 2. General Login (Any Role)
```
POST /api/auth/login
```

**Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### 3. Admin Login (Admin Only)
```
POST /api/auth/login/admin
```

**Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Note:** Will reject if user is not an Admin.

### 4. Seller Login (Sellers Only)
```
POST /api/auth/login/seller
```

**Body:**
```json
{
  "email": "seller@example.com",
  "password": "password123"
}
```

**Note:** Will reject if user is not a Seller.

### 5. Buyer Login (Buyers Only)
```
POST /api/auth/login/buyer
```

**Body:**
```json
{
  "email": "buyer@example.com",
  "password": "password123"
}
```

**Note:** Will reject if user is not a Buyer.

### 6. Driver Login (Drivers Only)
```
POST /api/auth/login/driver
```

**Body:**
```json
{
  "email": "driver@example.com",
  "password": "password123"
}
```

**Note:** Will reject if user is not a Driver.

### 7. Get Current User
```
GET /api/auth/me
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "MSME_Seller"
  },
  "profile": {
    "user_id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "MSME_Seller",
    "is_active": true,
    "created_at": "2024-01-01T00:00:00Z",
    "last_login_at": "2024-01-01T00:00:00Z"
  }
}
```

### 8. Refresh Token
```
POST /api/auth/refresh
```

**Body:**
```json
{
  "refresh_token": "v1.MR5..."
}
```

**Response:**
```json
{
  "session": {
    "access_token": "eyJhbGc...",
    "refresh_token": "v1.MR5...",
    "expires_at": 1234567890
  }
}
```

### 9. Logout
```
POST /api/auth/logout
```

**Response:**
```json
{
  "message": "Successfully logged out"
}
```

### 10. Forgot Password
```
POST /api/auth/forgot-password
```

**Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "If the email exists, a password reset link has been sent"
}
```

### 11. Update Password
```
POST /api/auth/update-password
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Body:**
```json
{
  "new_password": "newpassword123"
}
```

**Response:**
```json
{
  "message": "Password updated successfully"
}
```

## User Roles

- **Super_Admin**: Full system access
- **Admin**: Administrative access
- **MSME_Seller**: Seller operations
- **MSME_Buyer**: Buyer operations
- **Driver**: Driver operations

## How It Works

1. **Registration**: Creates user in Supabase Auth + profile in `users` table
2. **Login**: Authenticates with Supabase Auth, validates role, returns session
3. **Role-Specific Login**: Same as login but validates user has the required role
4. **Session Management**: Uses Supabase Auth tokens (access_token + refresh_token)
5. **Authorization**: All API requests use `Authorization: Bearer <access_token>` header

## Frontend Integration

### Login Example
```javascript
const response = await fetch('http://localhost:3002/api/auth/login/seller', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'seller@example.com',
    password: 'password123',
  }),
});

const data = await response.json();

// Store tokens
localStorage.setItem('access_token', data.session.access_token);
localStorage.setItem('refresh_token', data.session.refresh_token);
```

### Authenticated Request Example
```javascript
const response = await fetch('http://localhost:3002/api/shipments', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
    'Content-Type': 'application/json',
  },
});
```

## Supabase Dashboard Setup

### Required Configuration:

1. **Enable Email Auth**:
   - Go to: Authentication → Providers
   - Enable "Email" provider

2. **Configure Email Templates** (Optional):
   - Go to: Authentication → Email Templates
   - Customize registration, password reset emails

3. **Set Redirect URLs**:
   - Go to: Authentication → URL Configuration
   - Add: `http://localhost:5174/*` (for development)
   - Add your production URL

4. **Service Role Key** (For Admin Operations):
   - Go to: Settings → API
   - Copy "service_role" key
   - Add to `.env`: `SUPABASE_SERVICE_ROLE_KEY=your_service_role_key`

## Security Notes

- Access tokens expire after 1 hour (Supabase default)
- Refresh tokens expire after 7 days (Supabase default)
- Use HTTPS in production
- Store tokens securely (httpOnly cookies recommended for production)
- Never expose service_role key to frontend

## Testing

Test the authentication with curl:

```bash
# Register
curl -X POST http://localhost:3002/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User","role":"msme_seller"}'

# Login as Seller
curl -X POST http://localhost:3002/api/auth/login/seller \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get Current User
curl -X GET http://localhost:3002/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Migration Benefits

✅ Built-in security (password hashing, token management)
✅ Email verification support
✅ Password reset functionality
✅ OAuth providers support (Google, GitHub, etc.) - can be added
✅ Role-based access control
✅ Session management
✅ Automatic token refresh
✅ Better scalability
