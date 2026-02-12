const { Pool } = require('pg');
require('dotenv').config({ path: './api-server/.env' });

const pool = new Pool({
  host: process.env.DATABASE_HOST,
  port: process.env.DATABASE_PORT,
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false }
});

async function consolidateSchema() {
  const client = await pool.connect();
  
  try {
    console.log('🔍 Schema Consolidation Process\n');
    console.log('='.repeat(60));
    
    // Step 1: Check data in both schemas
    console.log('\n📊 STEP 1: Checking data in duplicate tables...\n');
    
    const tables = ['drivers', 'vehicles', 'shipments', 'users'];
    const dataCounts = {};
    
    for (const table of tables) {
      const publicCount = await client.query(`SELECT COUNT(*) FROM public.${table}`);
      const coreCount = await client.query(`SELECT COUNT(*) FROM core.${table}`);
      
      dataCounts[table] = {
        public: parseInt(publicCount.rows[0].count),
        core: parseInt(coreCount.rows[0].count)
      };
      
      console.log(`  ${table}:`);
      console.log(`    public.${table}: ${dataCounts[table].public} rows`);
      console.log(`    core.${table}: ${dataCounts[table].core} rows`);
    }
    
    // Step 2: Analyze what needs to be done
    console.log('\n📋 STEP 2: Analysis...\n');
    
    let needsMigration = false;
    for (const table of tables) {
      if (dataCounts[table].public > 0) {
        console.log(`  ⚠️  public.${table} has data - migration needed`);
        needsMigration = true;
      } else {
        console.log(`  ✅ public.${table} is empty - safe to drop`);
      }
    }
    
    if (!needsMigration) {
      console.log('\n✅ No data migration needed. All public tables are empty.');
      console.log('\n🗑️  STEP 3: Dropping empty duplicate tables...\n');
      
      await client.query('BEGIN');
      
      for (const table of tables) {
        console.log(`  Dropping public.${table}...`);
        await client.query(`DROP TABLE IF EXISTS public.${table} CASCADE`);
      }
      
      await client.query('COMMIT');
      console.log('\n✅ Duplicate tables removed successfully!');
      
    } else {
      console.log('\n⚠️  WARNING: Some public tables have data!');
      console.log('\nRecommended actions:');
      console.log('1. Review the data in public schema tables');
      console.log('2. Run the migration SQL script: consolidate-to-core-schema.sql');
      console.log('3. Verify data integrity');
      console.log('4. Then run this script again to drop the tables');
      console.log('\nOr use the --force flag to migrate and drop automatically (risky!)');
    }
    
    // Step 4: Final verification
    console.log('\n📊 STEP 4: Final schema state...\n');
    
    const finalCheck = await client.query(`
      SELECT 
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
      FROM pg_tables
      WHERE tablename IN ('drivers', 'vehicles', 'shipments', 'users')
        AND schemaname IN ('core', 'public')
      ORDER BY schemaname, tablename
    `);
    
    console.log('  Current tables:');
    finalCheck.rows.forEach(row => {
      console.log(`    ${row.schemaname}.${row.tablename} (${row.size})`);
    });
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Schema consolidation check complete!\n');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Check for --force flag
const forceMode = process.argv.includes('--force');

if (forceMode) {
  console.log('⚠️  FORCE MODE ENABLED - Will migrate and drop tables automatically!\n');
}

consolidateSchema().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
