#!/usr/bin/env node

/**
 * Database Connection Test Script
 * Tests PostgreSQL connection with different passwords
 */

const { Client } = require('pg');

console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║        PostgreSQL Database Connection Test                ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Common default passwords to try
const passwordsToTry = [
  'postgres',
  '1234',
  'admin',
  'password',
  'root',
  ''
];

async function testConnection(password) {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: password,
    database: 'postgres' // Connect to default postgres database
  });

  try {
    await client.connect();
    console.log(`✅ Connected successfully with password: "${password || '(empty)'}"`);
    
    // Check if msme_logistics database exists
    const result = await client.query(
      "SELECT datname FROM pg_database WHERE datname = 'msme_logistics'"
    );
    
    if (result.rows.length > 0) {
      console.log('✅ Database "msme_logistics" exists');
    } else {
      console.log('⚠️  Database "msme_logistics" does not exist');
      console.log('   Creating database...');
      
      try {
        await client.query('CREATE DATABASE msme_logistics');
        console.log('✅ Database "msme_logistics" created successfully');
      } catch (createErr) {
        console.log('❌ Failed to create database:', createErr.message);
      }
    }
    
    await client.end();
    return password;
  } catch (err) {
    if (err.message.includes('password authentication failed')) {
      return null; // Wrong password, try next
    } else {
      console.error('❌ Connection error:', err.message);
      return null;
    }
  }
}

async function main() {
  console.log('🔍 Testing PostgreSQL connection...\n');
  
  let correctPassword = null;
  
  for (const password of passwordsToTry) {
    process.stdout.write(`   Trying password: "${password || '(empty)'}"... `);
    const result = await testConnection(password);
    if (result !== null) {
      correctPassword = result;
      break;
    } else {
      console.log('❌ Failed');
    }
  }
  
  if (correctPassword === null) {
    console.log('\n❌ Could not connect with any common password.');
    console.log('\n📝 Please provide your PostgreSQL password:');
    console.log('   1. Open PostgreSQL installation directory');
    console.log('   2. Or reset password using pgAdmin');
    console.log('   3. Or run: ALTER USER postgres PASSWORD \'newpassword\';');
    console.log('\n   Then update the .env files with the correct password.\n');
    process.exit(1);
  }
  
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                  CONNECTION SUCCESSFUL                     ║');
  console.log('╠════════════════════════════════════════════════════════════╣');
  console.log(`║  Password: ${correctPassword.padEnd(48)}║`);
  console.log('║  Host: localhost                                           ║');
  console.log('║  Port: 5432                                                ║');
  console.log('║  User: postgres                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  console.log('📝 Next steps:');
  console.log('   1. Create .env files with these credentials');
  console.log('   2. Run database schema: backend/schema/logistics_core1.sql');
  console.log('   3. Test API server connection\n');
  
  // Create .env files
  const envContent = `# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=${correctPassword}
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Event Bus Configuration
EVENT_BUS_TYPE=memory

# Monitoring Agent Configuration
MONITORING_AVERAGE_SPEED_KMH=40
MONITORING_ROAD_DISTANCE_FACTOR=1.3
MONITORING_LOADING_TIME_MINUTES=30
MONITORING_BUFFER_TIME_MINUTES=15
MONITORING_DELAY_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_DELAY_MINUTES=120
MONITORING_AT_RISK_SPEED_THRESHOLD=60
MONITORING_DELAYED_SPEED_THRESHOLD=80
MONITORING_WARNING_THRESHOLD_MINUTES=30
MONITORING_CRITICAL_THRESHOLD_MINUTES=60
MONITORING_LOCATION_ACCURACY_THRESHOLD_METERS=1000

# Exception Resolution Agent Configuration
EXCEPTION_CRITICAL_TIMEOUT_MINUTES=30
EXCEPTION_URGENT_TIMEOUT_MINUTES=60
EXCEPTION_STANDARD_TIMEOUT_MINUTES=120
EXCEPTION_ESCALATION_TIMEOUT_HOURS=4
EXCEPTION_AUTO_ESCALATE_CRITICAL=true
EXCEPTION_ESCALATION_WARNING_THRESHOLD=0.75
EXCEPTION_SEARCH_RADIUS_KM=50
EXCEPTION_MAJOR_DELAY_THRESHOLD_MINUTES=180
EXCEPTION_MODERATE_DELAY_THRESHOLD_MINUTES=60
EXCEPTION_MAX_RETRY_ATTEMPTS=3

# Audit Agent Configuration
AUDIT_RETENTION_DAYS=2555
AUDIT_COMPRESSION_ENABLED=true
AUDIT_COMPRESSION_AGE_DAYS=90
AUDIT_COMPRESSION_ALGORITHM=gzip
AUDIT_BATCH_SIZE=1000
AUDIT_WRITE_TIMEOUT_MS=100
AUDIT_MAX_RETRY_ATTEMPTS=5
AUDIT_ALERT_ON_WRITE_FAILURE=true
AUDIT_ALERT_ON_DISK_SPACE_THRESHOLD=90
`;

  const apiEnvContent = `# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=msme_logistics
DATABASE_USER=postgres
DATABASE_PASSWORD=${correctPassword}

# JWT Configuration
JWT_SECRET=your_secure_jwt_secret_min_32_characters_long_change_in_production
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_ROUNDS=10

# CORS Configuration
CORS_ORIGIN=http://localhost:3001

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Event Bus Configuration
EVENT_BUS_TYPE=memory
`;

  const fs = require('fs');
  const path = require('path');
  
  try {
    fs.writeFileSync(
      path.join(__dirname, 'agents-service', '.env'),
      envContent
    );
    console.log('✅ Created: agents-service/.env');
    
    fs.writeFileSync(
      path.join(__dirname, 'api-server', '.env'),
      apiEnvContent
    );
    console.log('✅ Created: api-server/.env\n');
  } catch (err) {
    console.error('❌ Error creating .env files:', err.message);
  }
}

main().catch(console.error);
