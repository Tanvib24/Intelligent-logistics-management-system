# MSME Smart Logistics - Backend

Complete backend system for the MSME Smart Logistics platform, featuring a RESTful API server and autonomous event-driven agents.

## 🚀 Quick Start

### Windows
```powershell
cd backend
.\quick-start.ps1
```

### Mac/Linux
```bash
cd backend
chmod +x quick-start.sh
./quick-start.sh
```

Then follow the on-screen instructions to complete setup.

## 📋 What's Included

### 1. API Server (`/api-server`)
RESTful API with authentication, authorization, and CRUD operations.

**Features**:
- JWT-based authentication
- Role-based access control (RBAC)
- Input validation with Joi
- Rate limiting
- CORS support
- PostgreSQL database integration
- Event emission for state changes

**Endpoints**:
- `/api/auth` - Authentication (login, register, logout)
- `/api/shipments` - Shipment management
- `/api/warehouses` - Warehouse operations
- `/api/drivers` - Driver management
- `/api/vehicles` - Vehicle tracking

### 2. Agents Service (`/agents-service`)
Autonomous agents that monitor and respond to system events.

**Agents**:
- **MonitoringAgent** - Tracks shipments, calculates ETAs, detects delays
- **ExceptionResolutionAgent** - Handles exceptions with proposal-based workflow
- **AuditAgent** - Maintains immutable audit trail of all events

### 3. Database Schema (`/schema`)
Complete PostgreSQL schema with tables, indexes, and constraints.

**Tables**:
- users, msmes, warehouses, drivers, vehicles
- shipments, stock_movements, audit_log
- And more...

### 4. API Documentation (`/api`)
Detailed API specifications in markdown format.

### 5. Agent Specifications (`/agents`)
Comprehensive agent behavior documentation.

### 6. Documentation Generators (`/generators`)
Tools to generate documentation from system definitions.

## 🛠️ Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **PostgreSQL** 14+ ([Download](https://www.postgresql.org/download/))
- **npm** (comes with Node.js)

## 📦 Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd msme-smart-logistics/backend
```

### 2. Install Dependencies

**API Server**:
```bash
cd api-server
npm install
```

**Agents Service**:
```bash
cd agents-service
npm install
```

### 3. Set Up Database

Create database:
```bash
createdb -U postgres msme_logistics
```

Run schema:
```bash
psql -U postgres -d msme_logistics -f schema/logistics_core1.sql
```

### 4. Configure Environment

**API Server** (`api-server/.env`):
```env
PORT=3000
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password
JWT_SECRET=your_secure_secret_min_32_chars
```

**Agents Service** (`agents-service/.env`):
```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password
EVENT_BUS_TYPE=memory
```

### 5. Build Services

**API Server**:
```bash
cd api-server
npm run build
```

**Agents Service**:
```bash
cd agents-service
npm run build
```

## 🚀 Running the Services

### Development Mode

**Terminal 1 - API Server**:
```bash
cd api-server
npm run dev
```

**Terminal 2 - Agents Service**:
```bash
cd agents-service
npm run dev
```

### Production Mode

**API Server**:
```bash
cd api-server
npm run build
npm start
```

**Agents Service**:
```bash
cd agents-service
npm run build
npm start
```

## 🧪 Testing

### Test API Server
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{"status":"ok","timestamp":"2024-..."}
```

### Test Agents Service
```bash
cd agents-service
node test-agents.js
```

Expected output:
```
=== All agents working correctly! ===
```

### Create Test User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!",
    "name": "Test User",
    "role": "Super_Admin"
  }'
```

## 📚 Documentation

- **[Setup Guide](./SETUP_GUIDE.md)** - Detailed setup instructions
- **[API Documentation](./api/README.md)** - Complete API reference
- **[Agent Specifications](./agents/README.md)** - Agent behavior docs
- **[Database Schema](./schema/schema.md)** - Database structure
- **[API Server Status](./api-server/IMPLEMENTATION_STATUS.md)** - Implementation status
- **[Agents Service Status](./agents-service/STATUS.md)** - Agents status

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Applications                      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS/REST
                         v
┌─────────────────────────────────────────────────────────────┐
│                   API Server (Port 3000)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │   Auth   │  │Shipments │  │Warehouses│  │ Drivers  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │ Events
                         v
┌─────────────────────────────────────────────────────────────┐
│                Event Bus (Memory/Redis/Kafka)                │
└────────────────────────┬────────────────────────────────────┘
                         │ Subscribe
                         v
┌─────────────────────────────────────────────────────────────┐
│                      Agents Service                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Monitoring  │  │  Exception   │  │    Audit     │     │
│  │    Agent     │  │  Resolution  │  │    Agent     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │ Read/Write
                         v
┌─────────────────────────────────────────────────────────────┐
│              PostgreSQL Database (Port 5432)                 │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Configuration

### Environment Variables

**API Server**:
- `PORT` - Server port (default: 3000)
- `DATABASE_*` - Database connection settings
- `JWT_SECRET` - Secret for JWT tokens
- `JWT_EXPIRES_IN` - Token expiration time
- `EVENT_BUS_TYPE` - Event bus type (memory/redis/kafka)

**Agents Service**:
- `DATABASE_*` - Database connection settings
- `EVENT_BUS_TYPE` - Event bus type (memory/redis/kafka)
- `MONITORING_*` - Monitoring agent configuration
- `EXCEPTION_*` - Exception resolution agent configuration
- `AUDIT_*` - Audit agent configuration

See `.env.example` files for complete list.

## 🔐 Security

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control (RBAC)
- Input validation and sanitization
- Rate limiting
- CORS configuration
- SQL injection prevention
- XSS protection

## 📊 Monitoring

### API Server Logs
```bash
# Development
tail -f api-server/logs/app.log

# Production with PM2
pm2 logs api-server
```

### Agents Service Logs
```bash
# Development
tail -f agents-service/logs/app.log

# Production with PM2
pm2 logs agents-service
```

### Database Monitoring
```sql
-- Active connections
SELECT * FROM pg_stat_activity WHERE datname = 'msme_logistics';

-- Table sizes
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(tablename) DESC;
```

## 🚢 Deployment

### Using PM2 (Recommended)

Install PM2:
```bash
npm install -g pm2
```

Start services:
```bash
cd backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Using Docker

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f
```

### Using Kubernetes

```bash
# Apply configurations
kubectl apply -f k8s/

# Check status
kubectl get pods
kubectl get services
```

## 🐛 Troubleshooting

### Database Connection Failed
- Verify PostgreSQL is running: `pg_isready`
- Check credentials in `.env` file
- Ensure database exists: `psql -l`

### Port Already in Use
- Change PORT in `.env` file
- Or kill process: `lsof -ti:3000 | xargs kill -9`

### Build Errors
- Delete `node_modules`: `rm -rf node_modules`
- Reinstall: `npm install`
- Rebuild: `npm run build`

### Agents Not Receiving Events
- Verify EVENT_BUS_TYPE matches in both services
- Check Redis is running if using Redis
- Review event bus logs

## 📈 Performance

### Optimization Tips
- Use connection pooling for database
- Enable Redis for event bus in production
- Use PM2 cluster mode for API server
- Implement caching for frequently accessed data
- Add database indexes for common queries
- Use CDN for static assets

### Load Testing
```bash
# Install Apache Bench
apt-get install apache2-utils

# Test API endpoint
ab -n 1000 -c 10 http://localhost:3000/health
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Submit pull request

## 📝 License

Proprietary - MSME Smart Logistics Platform

## 🆘 Support

For issues or questions:
- Check documentation in `/docs`
- Review API specs in `/api`
- Check agent specs in `/agents`
- Review database schema in `/schema`

## ✅ Status

- ✅ API Server - Fully implemented and tested
- ✅ Agents Service - Fully implemented and tested
- ✅ Database Schema - Complete with all tables
- ✅ Documentation - Comprehensive guides available
- ✅ Configuration - Environment files ready
- ✅ Testing - Test scripts included

## 🎯 Next Steps

1. Set up production database
2. Configure Redis/Kafka for event bus
3. Deploy to cloud (AWS/Azure/GCP)
4. Set up monitoring and alerting
5. Configure CI/CD pipeline
6. Implement frontend application
7. Add integration tests
8. Set up automated backups

---

**Built with ❤️ for MSME businesses**
