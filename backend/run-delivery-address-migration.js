const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: 'localhost',
  database: 'logistics_core1',
  user: 'postgres',
  password: 'Maheen@2115',
  port: 5432
});

async function runMigration() {
  try {
    console.log('Running delivery address migration...');
    
    // Read migration SQL
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'schema', 'add-delivery-address-columns.sql'),
      'utf8'
    );
    
    // Execute migration
    await pool.query(migrationSQL);
    
    console.log('✓ Migration completed successfully');
    
    // Verify columns were added
    const result = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'core' AND table_name = 'shipments'
      AND column_name IN ('buyer_msme_id', 'delivery_street', 'delivery_city', 
                          'delivery_state', 'delivery_pincode', 'delivery_latitude', 
                          'delivery_longitude', 'notes')
      ORDER BY column_name
    `);
    
    console.log('\n✓ New columns added:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name} (${row.data_type})`);
    });
    
    await pool.end();
  } catch (error) {
    console.error('✗ Migration failed:', error.message);
    await pool.end();
    process.exit(1);
  }
}

runMigration();
