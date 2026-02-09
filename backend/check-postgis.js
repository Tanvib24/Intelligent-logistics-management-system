/**
 * Check PostGIS availability and installation status
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'logistics_core1',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Maheen@2115',
});

async function checkPostGIS() {
  try {
    console.log('Checking PostGIS status...\n');
    
    // Check if PostGIS is available
    const available = await pool.query(`
      SELECT * FROM pg_available_extensions WHERE name = 'postgis'
    `);
    
    console.log('PostGIS availability:', available.rows.length > 0 ? 'YES' : 'NO');
    if (available.rows.length > 0) {
      console.log('Available version:', available.rows[0].default_version);
    }
    
    // Check if PostGIS is installed/enabled
    const installed = await pool.query(`
      SELECT * FROM pg_extension WHERE extname = 'postgis'
    `);
    
    console.log('PostGIS installed:', installed.rows.length > 0 ? 'YES' : 'NO');
    if (installed.rows.length > 0) {
      console.log('Installed version:', installed.rows[0].extversion);
    }
    
    // If available but not installed, try to enable it
    if (available.rows.length > 0 && installed.rows.length === 0) {
      console.log('\nAttempting to enable PostGIS extension...');
      try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS postgis');
        console.log('✓ PostGIS extension enabled successfully!');
        
        // Verify
        const version = await pool.query('SELECT PostGIS_Version()');
        console.log('PostGIS version:', version.rows[0].postgis_version);
      } catch (error) {
        console.error('✗ Failed to enable PostGIS:', error.message);
      }
    }
    
    // If not available at all
    if (available.rows.length === 0) {
      console.log('\n✗ PostGIS is NOT available in this PostgreSQL installation');
      console.log('\nTo install PostGIS:');
      console.log('1. Download PostGIS from: https://postgis.net/install/');
      console.log('2. Or use Stack Builder (comes with PostgreSQL installer)');
      console.log('3. Or install via package manager:');
      console.log('   - Windows: Use Stack Builder or download from postgis.net');
      console.log('   - Linux: sudo apt-get install postgis postgresql-14-postgis-3');
      console.log('   - macOS: brew install postgis');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkPostGIS();
