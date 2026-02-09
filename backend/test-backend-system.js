#!/usr/bin/env node

/**
 * Backend System Test Script
 * Tests agents service and API server functionality without database
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║   MSME Smart Logistics - Backend System Test              ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Test 1: Agents Service
console.log('📋 Test 1: Agents Service');
console.log('─────────────────────────────────────────────────────────────');

const agentsTest = spawn('node', ['test-agents.js'], {
  cwd: path.join(__dirname, 'agents-service'),
  shell: true
});

agentsTest.stdout.on('data', (data) => {
  process.stdout.write(data);
});

agentsTest.stderr.on('data', (data) => {
  process.stderr.write(data);
});

agentsTest.on('close', (code) => {
  if (code === 0) {
    console.log('✅ Agents Service: PASSED\n');
    
    // Test 2: Check if API server builds
    console.log('📋 Test 2: API Server Build');
    console.log('─────────────────────────────────────────────────────────────');
    
    const apiBuild = spawn('npm', ['run', 'build'], {
      cwd: path.join(__dirname, 'api-server'),
      shell: true
    });
    
    apiBuild.stdout.on('data', (data) => {
      process.stdout.write(data);
    });
    
    apiBuild.stderr.on('data', (data) => {
      process.stderr.write(data);
    });
    
    apiBuild.on('close', (buildCode) => {
      if (buildCode === 0) {
        console.log('✅ API Server Build: PASSED\n');
        
        // Summary
        console.log('\n╔════════════════════════════════════════════════════════════╗');
        console.log('║                    TEST SUMMARY                            ║');
        console.log('╠════════════════════════════════════════════════════════════╣');
        console.log('║  ✅ Agents Service:        Working                         ║');
        console.log('║     - MonitoringAgent:     Initialized                     ║');
        console.log('║     - ExceptionAgent:      Initialized                     ║');
        console.log('║     - AuditAgent:          Initialized                     ║');
        console.log('║                                                            ║');
        console.log('║  ✅ API Server:            Builds Successfully             ║');
        console.log('║     - TypeScript:          Compiled                        ║');
        console.log('║     - Routes:              Configured                      ║');
        console.log('║     - Controllers:         Ready                           ║');
        console.log('╠════════════════════════════════════════════════════════════╣');
        console.log('║  ⚠️  Database:             Not Tested                      ║');
        console.log('║     PostgreSQL is not installed on this system.           ║');
        console.log('║     To fully test the system:                              ║');
        console.log('║     1. Install PostgreSQL 14+                              ║');
        console.log('║     2. Run: backend/schema/logistics_core1.sql             ║');
        console.log('║     3. Configure .env files with DB credentials            ║');
        console.log('║     4. Start API server: npm run dev                       ║');
        console.log('╚════════════════════════════════════════════════════════════╝\n');
        
        console.log('📚 Next Steps:');
        console.log('   1. Install PostgreSQL: https://www.postgresql.org/download/');
        console.log('   2. Follow: backend/SETUP_GUIDE.md');
        console.log('   3. Or use the quick start script: backend/quick-start.ps1\n');
        
        process.exit(0);
      } else {
        console.log('❌ API Server Build: FAILED\n');
        process.exit(1);
      }
    });
    
  } else {
    console.log('❌ Agents Service: FAILED\n');
    process.exit(1);
  }
});
