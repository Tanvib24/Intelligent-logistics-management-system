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

async function checkFullSchema() {
  try {
    console.log('🔍 Checking Database Schema...\n');
    console.log('Connecting to:', process.env.DATABASE_HOST);

    // 1. List all schemas
    console.log('📁 SCHEMAS:');
    console.log('='.repeat(50));
    const schemas = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
      ORDER BY schema_name
    `);
    schemas.rows.forEach(row => console.log(`  - ${row.schema_name}`));

    // 2. List all tables
    console.log('\n📊 TABLES:');
    console.log('='.repeat(50));
    const tables = await pool.query(`
      SELECT 
        schemaname as schema,
        tablename as table_name,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
      FROM pg_tables
      WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
      ORDER BY schemaname, tablename
    `);
    tables.rows.forEach(row => {
      console.log(`  ${row.schema}.${row.table_name} (${row.size})`);
    });

    // 3. Complete schema overview
    console.log('\n📋 COLUMNS BY TABLE:');
    console.log('='.repeat(50));
    const columns = await pool.query(`
      SELECT 
        table_schema,
        table_name,
        column_name,
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
      ORDER BY table_schema, table_name, ordinal_position
    `);
    
    let currentTable = '';
    columns.rows.forEach(row => {
      const tableName = `${row.table_schema}.${row.table_name}`;
      if (tableName !== currentTable) {
        console.log(`\n  ${tableName}:`);
        currentTable = tableName;
      }
      const nullable = row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
      const defaultVal = row.column_default ? ` DEFAULT ${row.column_default}` : '';
      console.log(`    - ${row.column_name}: ${row.data_type} ${nullable}${defaultVal}`);
    });

    // 4. Primary keys
    console.log('\n\n🔑 PRIMARY KEYS:');
    console.log('='.repeat(50));
    const pks = await pool.query(`
      SELECT 
        tc.table_schema,
        tc.table_name,
        kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY tc.table_schema, tc.table_name
    `);
    pks.rows.forEach(row => {
      console.log(`  ${row.table_schema}.${row.table_name}: ${row.column_name}`);
    });

    // 5. Foreign keys
    console.log('\n\n🔗 FOREIGN KEYS:');
    console.log('='.repeat(50));
    const fks = await pool.query(`
      SELECT 
        tc.table_schema,
        tc.table_name,
        kcu.column_name,
        ccu.table_schema AS foreign_table_schema,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY tc.table_schema, tc.table_name
    `);
    fks.rows.forEach(row => {
      console.log(`  ${row.table_schema}.${row.table_name}.${row.column_name}`);
      console.log(`    → ${row.foreign_table_schema}.${row.foreign_table_name}.${row.foreign_column_name}`);
    });

    // 6. Row counts
    console.log('\n\n📈 ROW COUNTS:');
    console.log('='.repeat(50));
    const counts = await pool.query(`
      SELECT 
        schemaname,
        relname as table_name,
        n_live_tup as row_count
      FROM pg_stat_user_tables
      ORDER BY schemaname, relname
    `);
    counts.rows.forEach(row => {
      console.log(`  ${row.schemaname}.${row.table_name}: ${row.row_count} rows`);
    });

    console.log('\n✅ Schema check complete!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

checkFullSchema();
