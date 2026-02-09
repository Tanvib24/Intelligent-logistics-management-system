# MSME Smart Logistics - Quick Start Guide

Complete guide to get the entire system up and running.

## System Overview

The MSME Smart Logistics platform consists of three main components:
1. **PostgreSQL Database** - Data storage
2. **Backend Services** - API Server & Agents Service
3. **Frontend Application** - React web interface

## Prerequisites

- PostgreSQL 18 installed
- Node.js 18+ installed
- Windows PowerShell (for Windows users)

## Step 1: Database Setup

Your database is already configured:
- Database name: `logistics_core1`
- User: `postgres`
- Password: `Maheen@2115`
- Port: 5432

The schema has been loaded with all necessary tables in the following schemas:
- `core` - Core logistics tables
- `warehouse` - Warehouse management tables
- `audit` - Audit and logging tables

## Step 2: Start Backend Services

### API Server

1. Navigate to the API server directory:
```powershell
cd msme-smart-logistics\backend\api-server
```

2. Start the server:
```powershell
npm run dev
```

The API server will start on **http://localhost:3000**

### Agents Service

1. Open a new terminal and navigate to the agents service directory:
```powershell
cd msme-smart-logistics\backend\agents-service
```

2. Start the service:
```powershell
npm run dev
```

The agents service will start and connect to the database.

## Step 3: Start Frontend Application

1. Open a new terminal and navigate to the frontend directory:
```powershell
cd msme-smart-logistics\frontend
```

2. Start the development server:
```powershell
npm run dev
```

The frontend will be available at **http://localhost:5173**

## Step 4: Access the Application

1. Open your browser and go to: **http://localhost:5173**

2. You'll see the login page. Register a new account:
   - Click "Register here"
   - Fill in your details
   - Click "Create Account"

3. After registration, you'll be automatically logged in and redirected to the dashboard.

## Application Features

### Dashboard
- View real-time statistics
- Monitor active shipments
- Check vehicle and driver availability
- Quick action buttons

### Shipments
- Track all shipments
- View shipment status
- Monitor current locations
- Check delivery estimates

### Vehicles
- View vehicle fleet
- Check availability status
- Monitor capacity
- Track locations

### Drivers
- Manage driver roster
- Check availability
- View contact information
- Monitor duty status

### Warehouses
- Monitor warehouse capacity
- Track utilization
- View stock levels
- Check locations

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Port 5173)                     │
│              React + TypeScript + Tailwind CSS               │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP/REST API
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Server (Port 3000)                     │
│                    Express + TypeScript                      │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
┌──────────────────┐          ┌──────────────────────┐
│  Agents Service  │          │  PostgreSQL Database │
│   (Port 3001)    │◄─────────┤   logistics_core1    │
│   Event-Driven   │          │     Port 5432        │
└──────────────────┘          └──────────────────────┘
```

## Environment Configuration

### Backend API Server (.env)
```env
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=logistics_core1
DB_USER=postgres
DB_PASSWORD=Maheen@2115

# JWT
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=24h

# Event Bus
EVENT_BUS_TYPE=memory
```

### Agents Service (.env)
```env
PORT=3001
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=logistics_core1
DB_USER=postgres
DB_PASSWORD=Maheen@2115

# Event Bus
EVENT_BUS_TYPE=memory
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:3000/api
```

## Troubleshooting

### Database Connection Issues
1. Verify PostgreSQL is running:
```powershell
psql -U postgres -c "SELECT version();"
```

2. Check if the database exists:
```powershell
psql -U postgres -c "\l"
```

### Backend Not Starting
1. Check if the port is already in use
2. Verify environment variables in `.env` files
3. Ensure database credentials are correct

### Frontend Not Loading
1. Check if the backend API is running
2. Verify `VITE_API_URL` in frontend `.env`
3. Clear browser cache and reload

### Port Conflicts
If ports are already in use, you can change them:
- API Server: Edit `PORT` in `backend/api-server/.env`
- Agents Service: Edit `PORT` in `backend/agents-service/.env`
- Frontend: Vite will automatically use the next available port

## Testing the System

### 1. Test Backend API
```powershell
# Test health endpoint
curl http://localhost:3000/health

# Test authentication
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"test@example.com\",\"password\":\"password123\",\"name\":\"Test User\",\"role\":\"user\"}"
```

### 2. Test Frontend
1. Open http://localhost:5173
2. Register a new account
3. Navigate through different pages
4. Check browser console for errors

## Development Workflow

1. **Make Changes**: Edit code in your preferred editor
2. **Hot Reload**: Changes are automatically reflected
3. **Test**: Verify functionality in the browser
4. **Commit**: Save your changes to version control

## Production Deployment

### Build Frontend
```powershell
cd msme-smart-logistics\frontend
npm run build
```

### Build Backend
```powershell
cd msme-smart-logistics\backend\api-server
npm run build

cd ..\agents-service
npm run build
```

## Next Steps

1. **Customize**: Modify the UI to match your branding
2. **Extend**: Add new features and endpoints
3. **Integrate**: Connect with external services
4. **Deploy**: Set up production environment
5. **Monitor**: Implement logging and monitoring

## Support

For issues or questions:
1. Check the logs in each service
2. Review the README files in each directory
3. Check the API documentation
4. Review the database schema

## Key Files

- `backend/api-server/src/index.ts` - API server entry point
- `backend/agents-service/src/index.ts` - Agents service entry point
- `frontend/src/App.tsx` - Frontend routing
- `backend/schema/logistics_core1.sql` - Database schema

## Success Indicators

✅ PostgreSQL is running and accessible
✅ API Server starts without errors
✅ Agents Service connects to database
✅ Frontend loads in browser
✅ Can register and login
✅ Dashboard displays correctly
✅ All pages are accessible

Congratulations! Your MSME Smart Logistics platform is now running! 🎉
