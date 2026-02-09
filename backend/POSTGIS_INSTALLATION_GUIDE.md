# PostGIS Installation Guide for Windows

## Overview

PostGIS is a spatial database extension for PostgreSQL that adds support for geographic objects and spatial queries. It's required for the Geofencing and Real-Time Vehicle Tracking System.

## Current Status

- **PostgreSQL Version**: 18
- **Database**: logistics_core1
- **PostGIS Status**: NOT INSTALLED ❌

## Installation Methods

### Method 1: Stack Builder (Recommended for Windows)

Stack Builder is included with the PostgreSQL Windows installer and is the easiest way to install PostGIS.

#### Steps:

1. **Launch Stack Builder**
   - Find "Stack Builder" in your Start Menu under PostgreSQL 18
   - Or navigate to: `C:\Program Files\PostgreSQL\18\bin\StackBuilder.exe`

2. **Select PostgreSQL Installation**
   - Choose your PostgreSQL 18 installation from the dropdown
   - Click "Next"

3. **Select PostGIS**
   - Expand "Spatial Extensions"
   - Check "PostGIS 3.x Bundle for PostgreSQL 18"
   - Click "Next"

4. **Download and Install**
   - Stack Builder will download and install PostGIS
   - Follow the installation wizard
   - Accept default settings

5. **Verify Installation**
   - Open a new PowerShell window
   - Navigate to the backend directory
   - Run: `node check-postgis.js`
   - You should see "PostGIS availability: YES"

### Method 2: Manual Download

If Stack Builder is not available, you can download PostGIS manually.

#### Steps:

1. **Download PostGIS**
   - Visit: https://postgis.net/windows_downloads/
   - Download PostGIS for PostgreSQL 18 (64-bit)
   - Example: `postgis-bundle-pg18-3.4.2x64.zip`

2. **Extract and Install**
   - Extract the ZIP file
   - Run the installer executable
   - Follow the installation wizard
   - Select your PostgreSQL 18 installation directory

3. **Verify Installation**
   - Run: `node check-postgis.js`

### Method 3: PostgreSQL Application Stack Builder

If you installed PostgreSQL using the EnterpriseDB installer:

1. Open "Application Stack Builder" from Start Menu
2. Select your PostgreSQL 18 server
3. Navigate to "Spatial Extensions"
4. Select PostGIS
5. Complete the installation

## After Installation

Once PostGIS is installed, you need to enable it in your database and create the tracking schema.

### Step 1: Enable PostGIS Extension

Run the check script to automatically enable PostGIS:

```powershell
node check-postgis.js
```

This will:
- Check if PostGIS is available
- Automatically enable it if available but not enabled
- Show the PostGIS version

### Step 2: Create Tracking Schema

Once PostGIS is enabled, run the setup script:

```powershell
node setup-tracking-schema.js
```

This will create:
- `tracking` schema
- `tracking.geofences` table (with PostGIS geometry column)
- `tracking.vehicle_locations` table (with PostGIS point column)
- `tracking.geofence_events` table
- `tracking.tracking_sessions` table
- Spatial indexes for optimal geospatial queries
- Foreign key constraints to existing tables

### Step 3: Verify Setup

Run the test script to verify everything is working:

```powershell
node test-tracking-schema.js
```

This will:
- Test database connection
- Verify PostGIS is enabled
- Check all tables were created
- Verify spatial indexes
- Test sample data insertion
- Validate foreign key constraints

## Troubleshooting

### Issue: "PostGIS availability: NO"

**Solution**: PostGIS is not installed. Follow one of the installation methods above.

### Issue: "PostGIS availability: YES" but "PostGIS installed: NO"

**Solution**: PostGIS is available but not enabled. Run:

```powershell
node check-postgis.js
```

The script will automatically enable it.

### Issue: Stack Builder not found

**Solution**: 
1. Check if PostgreSQL was installed using the EnterpriseDB installer
2. Look for Stack Builder in: `C:\Program Files\PostgreSQL\18\bin\`
3. If not found, use Method 2 (Manual Download)

### Issue: Permission denied when enabling PostGIS

**Solution**: 
1. Make sure you're using the `postgres` superuser account
2. Check your database password is correct
3. Verify PostgreSQL service is running

### Issue: "could not load library" error

**Solution**:
1. Restart PostgreSQL service after installing PostGIS
2. Open Services (services.msc)
3. Find "postgresql-x64-18"
4. Right-click → Restart

## What PostGIS Provides

Once installed, PostGIS adds:

- **Geometry Types**: POINT, LINESTRING, POLYGON, etc.
- **Spatial Functions**: ST_Contains, ST_Distance, ST_Intersects, etc.
- **Spatial Indexes**: GIST indexes for fast geospatial queries
- **Coordinate Systems**: Support for different SRIDs (we use 4326 for WGS84)

## Required for Geofencing System

The tracking system uses PostGIS for:

1. **Storing Geofences**: Circular and polygon boundaries
2. **Vehicle Locations**: GPS coordinates as POINT geometries
3. **Geofence Detection**: ST_Contains for point-in-polygon checks
4. **Distance Calculations**: ST_Distance for circular geofence checks
5. **Spatial Queries**: Fast queries using GIST indexes

## Next Steps After Installation

1. ✅ Install PostGIS (this guide)
2. ✅ Enable PostGIS extension (`node check-postgis.js`)
3. ✅ Create tracking schema (`node setup-tracking-schema.js`)
4. ✅ Verify setup (`node test-tracking-schema.js`)
5. ⏭️ Implement backend services (GeofenceService, TrackingService)
6. ⏭️ Create API endpoints
7. ⏭️ Set up WebSocket server
8. ⏭️ Implement frontend map component

## Support

If you encounter issues:

1. Check PostgreSQL version: `psql --version` or check in pgAdmin
2. Check PostgreSQL is running: Services → postgresql-x64-18
3. Verify database exists: Connect via pgAdmin or psql
4. Check logs: `C:\Program Files\PostgreSQL\18\data\log\`

## References

- PostGIS Official Site: https://postgis.net/
- PostGIS Documentation: https://postgis.net/docs/
- PostgreSQL Downloads: https://www.postgresql.org/download/windows/
- Stack Builder Guide: https://www.enterprisedb.com/docs/supported-open-source/postgresql/installer/02_installing_postgresql_with_the_graphical_installation_wizard/01_invoking_the_graphical_installer/
