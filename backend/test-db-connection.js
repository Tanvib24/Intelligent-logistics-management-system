const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

console.log('\n🔍 Testing Database Connections\n');
console.log('═'.repeat(60));

// Test 1: Connection Pooler (port 6543)
async function testPooler() {
  console.log('\n1️⃣  Testing Connection Pooler (port 6543)...');
  console.log('─'.repeat(60));
  
  const pooler = new Pool({
    host: process.env.DATABASE_HOST,
    port: 6543,
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    connectionTimeoutMillis: 5000
  });
  
  try {
    const result = await pooler.query('SELECT NOW()');
    console.log('✅ Pooler connection successful!');
    console.log(`   Time: ${result.rows[0].now}`);
    await pooler.end();
    return true;
  } catch (error) {
    console.log('❌ Pooler connection failed:', error.message);
    await pooler.end();
    return false;
  }
}

// Test 2: Direct Connection (port 5432)
async function testDirect() {
  console.log('\n2️⃣  Testing Direct Connection (port 5432)...');
  console.log('─'.repeat(60));
  
  const direct = new Pool({
    host: process.env.DATABASE_HOST.replace('.pooler', ''),
    port: 5432,
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    connectionTimeoutMillis: 5000
  });
  
  try {
    const result = await direct.query('SELECT NOW()');
    console.log('✅ Direct connection successful!');
    console.log(`   Time: ${result.rows[0].now}`);
    await direct.end();
    return true;
  } catch (error) {
    console.log('❌ Direct connection failed:', error.message);
    await direct.end();
    return false;
  }
}

// Test 3: Query core.users table
async function testCoreUsers() {
  console.log('\n3️⃣  Testing core.users table access...');
  console.log('─'.repeat(60));
  
  const pool = new Pool({
    host: process.env.DATABASE_HOST.replace('.pooler', ''),
    port: 5432,
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD
  });
  
  try {
    const result = await pool.query('SELECT COUNT(*) FROM core.users');
    console.log('✅ core.users table accessible!');
    console.log(`   Total users: ${result.rows[0].count}`);
    await pool.end();
    return true;
  } catch (error) {
    console.log('❌ core.users access failed:', error.message);
    await pool.end();
    return false;
  }
}

// Run all tests
async function runTests() {
  const poolerWorks = await testPooler();
  const directWorks = await testDirect();
  
  if (directWorks) {
    await testCoreUsers();
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('📊 SUMMARY');
  console.log('═'.repeat(60));
  console.log(`Pooler (6543):  ${poolerWorks ? '✅ Working' : '❌ Failed'}`);
  console.log(`Direct (5432):  ${directWorks ? '✅ Working' : '❌ Failed'}`);
  
  if (!poolerWorks && directWorks) {
    console.log('\n💡 Recommendation: Use direct connection (port 5432)');
    console.log('   The pooler is not accessible from your local machine.');
  }
  
  console.log('\n');
}

runTests().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
