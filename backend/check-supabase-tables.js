// Quick script to check what's in your Supabase database
const { Pool } = require('pg');

const pool = new Pool({
  host: 'db.hrawioxahfinjocdyelg.supabase.co',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: process.env.DB_PASSWORD || 'YOUR_PASSWORD_HERE', // Replace with your actual password
  ssl: {
    rejectUnauthorized: false
  }
});

async function checkDatabase() {
  try {
    console.log('🔍 Connecting to Supabase...\n');
    
    // Test connection
    const testResult = await pool.query('SELECT NOW()');
    console.log('✅ Connection successful!');
    console.log(`   Server time: ${testResult.rows[0].now}\n`);
    
    // Check schemas
    console.log('📁 Checking schemas...');
    const schemasResult = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name IN ('core', 'warehouse', 'audit', 'tracking')
      ORDER BY schema_name
    `);
    
    if (schemasResult.rows.length === 0) {
      console.log('❌ No custom schemas found!');
      console.log('   This means migration scripts have NOT been run yet.\n');
      console.log('📋 Next steps:');
      console.log('   1. Go to: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/sql/new');
      console.log('   2. Copy contents of: backend/supabase-migration/01_create_schemas_and_core_tables.sql');
      console.log('   3. Paste into SQL Editor and click RUN');
      console.log('   4. Copy contents of: backend/supabase-migration/02_create_tracking_schema.sql');
      console.log('   5. Paste into SQL Editor and click RUN\n');
    } else {
      console.log(`✅ Found ${schemasResult.rows.length} custom schemas:`);
      schemasResult.rows.forEach(row => {
        console.log(`   - ${row.schema_name}`);
      });
      console.log('');
      
      // Check tables
      console.log('📊 Checking tables...');
      const tablesResult = await pool.query(`
        SELECT table_schema, table_name 
        FROM information_schema.tables 
        WHERE table_schema IN ('core', 'warehouse', 'audit', 'tracking')
        AND table_type = 'BASE TABLE'
        ORDER BY table_schema, table_name
      `);
      
      if (tablesResult.rows.length === 0) {
        console.log('❌ No tables found in custom schemas!');
      } else {
        console.log(`✅ Found ${tablesResult.rows.length} tables:`);
        let currentSchema = '';
        tablesResult.rows.forEach(row => {
          if (row.table_schema !== currentSchema) {
            currentSchema = row.table_schema;
            console.log(`\n   ${currentSchema} schema:`);
          }
          console.log(`   - ${row.table_name}`);
        });
      }
    }
    
    console.log('\n✅ Database check complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.message.includes('password authentication failed')) {
      console.log('\n💡 Fix: Update DB_PASSWORD in this script or set environment variable');
      console.log('   Get password from: https://hrawioxahfinjocdyelg.supabase.co/project/hrawioxahfinjocdyelg/settings/database');
    } else if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Fix: Check if Supabase project is paused');
      console.log('   Go to: https://hrawioxahfinjocdyelg.supabase.co');
      console.log('   Click "Resume" if project is paused');
    }
  } finally {
    await pool.end();
  }
}

checkDatabase();
