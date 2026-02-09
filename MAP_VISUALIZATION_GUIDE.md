# Map Visualization Guide - Phase-1 Geofencing

## Overview

The map visualization displays Phase-1 geofencing zones, predefined routes, vehicle positions, and warehouses in real-time. This guide explains how everything is rendered and how to use the map features.

---

## What's Displayed on the Map

### 1. **Geofence Zones** (Toggle: ON by default)

Static geofence zones from `backend/api-server/src/config/geofences.config.json`:

#### Zone Types & Colors:

- **CONGESTION_ZONE** 
  - HIGH severity: Red (#dc2626)
  - MEDIUM severity: Amber (#f59e0b)
  - Dashed border, 15% opacity fill
  - Example: Downtown Congestion Zone, Market Area

- **WAREHOUSE_ZONE**
  - Green (#10b981)
  - Dashed border, 15% opacity fill
  - Example: Main Warehouse Zone

- **RESTRICTED_ZONE**
  - HIGH severity: Dark Red (#7c2d12)
  - MEDIUM severity: Orange (#ea580c)
  - Dashed border, 15% opacity fill
  - Example: Low Bridge Area, Residential No-Heavy-Vehicle Zone

#### Zone Information (Click to view):
- Zone name and type
- Severity level (color-coded badge)
- Speed limit (if applicable)
- Max dwell time
- Height/weight restrictions (if applicable)

### 2. **Routes** (Toggle: OFF by default)

Predefined routes from `backend/api-server/src/config/routes.config.json`:

#### Route Types & Colors:

- **FASTEST** (Main Highway Route)
  - Blue (#3b82f6)
  - Solid line
  - 45 min, 25 km

- **SAFE** (Inner City Route)
  - Green (#10b981)
  - Dashed line
  - 60 min, 22 km

- **HEAVY_VEHICLE** (Heavy Vehicle Bypass)
  - Purple (#8b5cf6)
  - Dashed line
  - 55 min, 28 km

#### Route Features:
- Polyline showing the path
- Numbered waypoint markers (1, 2, 3...)
- Click route or waypoint for details:
  - Route name and type
  - Estimated duration and distance
  - Traffic pattern

### 3. **Vehicle Markers**

Real-time vehicle positions:

- **Blue circular marker** with truck icon
- Shows current location
- Updates in real-time (via WebSocket)
- Click for details:
  - Registration number
  - Vehicle type
  - Driver name
  - Current speed
  - Last update time

### 4. **Warehouse Markers**

Warehouse locations:

- **Green square marker** with building icon
- Fixed positions
- Click for details:
  - Warehouse name
  - Location address

---

## How It Works

### Data Flow

```
Backend APIs → Frontend State → Leaflet Map Layers
```

#### 1. **Geofence Zones**
```typescript
GET /api/geofences/config
→ Returns static zones from geofences.config.json
→ Rendered as L.circle() or L.polygon()
→ Color-coded by type and severity
```

#### 2. **Routes**
```typescript
GET /api/routes
→ Returns predefined routes from routes.config.json
→ Rendered as L.polyline() with waypoint markers
→ Color-coded by route type
```

#### 3. **Vehicles**
```typescript
GET /api/vehicles
→ Returns vehicles with current locations
→ Rendered as L.marker() with custom icons
→ Updates via WebSocket for real-time tracking
```

#### 4. **Warehouses**
```typescript
GET /api/warehouses
→ Returns warehouse locations
→ Rendered as L.marker() with custom icons
```

### Map Component Architecture

```
MapComponent.tsx
├── State Management
│   ├── geofenceZones (from API)
│   ├── routes (from API)
│   ├── vehicles (from props)
│   ├── geofences (from props)
│   └── warehouses (from props)
│
├── Layer References
│   ├── zoneLayersRef (geofence zones)
│   ├── routeLayersRef (route polylines)
│   ├── vehicleMarkersRef (vehicle markers)
│   ├── geofenceLayersRef (user geofences)
│   └── warehouseMarkersRef (warehouse markers)
│
└── Effects
    ├── Initialize map
    ├── Fetch geofence zones
    ├── Fetch routes
    ├── Render zones
    ├── Render routes
    ├── Update vehicle markers
    ├── Update geofence layers
    └── Update warehouse markers
```

---

## Using the Map

### Toggle Controls

Located in the top-right of the Tracking page:

1. **Geofence Zones Button**
   - Click to show/hide geofence zones
   - Default: ON (blue when active)
   - Useful for: Seeing congestion areas, restrictions, warehouse zones

2. **Routes Button**
   - Click to show/hide predefined routes
   - Default: OFF (gray when inactive)
   - Useful for: Planning routes, seeing alternatives

### Interacting with Map Elements

#### Click on Geofence Zone:
- View zone details in popup
- See severity, rules, restrictions
- Understand why delays might occur

#### Click on Route:
- View route details in popup
- See duration, distance, traffic pattern
- Compare with alternative routes

#### Click on Vehicle:
- View vehicle details in popup
- See driver, speed, last update
- Track real-time movement

#### Click on Waypoint:
- View waypoint name
- Understand route checkpoints

### Sidebar Panels

#### Active Vehicles Panel:
- List of all vehicles
- Status: Active (green) or Offline (gray)
- Click vehicle to center map on it
- Shows last update time

#### Geofences Panel:
- List of user-defined geofences
- Color-coded by type
- Click to center map on geofence

#### Warehouses Panel:
- List of all warehouses
- Shows name and location

---

## Visual Legend

### Geofence Zones

| Zone Type | Color | Pattern | Severity |
|-----------|-------|---------|----------|
| Congestion (High) | Red | Dashed | HIGH |
| Congestion (Medium) | Amber | Dashed | MEDIUM |
| Warehouse | Green | Dashed | LOW |
| Restricted (High) | Dark Red | Dashed | HIGH |
| Restricted (Medium) | Orange | Dashed | MEDIUM |

### Routes

| Route Type | Color | Pattern | Purpose |
|------------|-------|---------|---------|
| FASTEST | Blue | Solid | Main highway, quickest |
| SAFE | Green | Dashed | Inner city, safer |
| HEAVY_VEHICLE | Purple | Dashed | For heavy trucks |

### Markers

| Type | Icon | Color | Purpose |
|------|------|-------|---------|
| Vehicle | Truck | Blue | Real-time position |
| Warehouse | Building | Green | Fixed location |
| Waypoint | Number | Route color | Route checkpoint |

---

## Real-Time Updates

### Vehicle Position Updates

1. **WebSocket Connection**
   - Establishes connection on page load
   - Receives location updates in real-time
   - Updates vehicle markers smoothly

2. **Update Frequency**
   - Depends on driver app sending location
   - Typically every 30-60 seconds
   - Shows "last updated" timestamp

3. **Geofence Detection**
   - Backend detects zone entry/exit
   - Emits events to Monitoring Agent
   - Triggers delay attribution
   - May generate reroute proposals

### Event Flow

```
Driver updates location
    ↓
POST /api/tracking/location
    ↓
Geofence detection triggered
    ↓
Events emitted:
  - GeofenceEntered
  - GeofenceExited
  - ProlongedStayInZone
  - RouteRestrictionViolated
    ↓
Monitoring Agent processes
    ↓
Delay attribution
    ↓
Exception Resolution Agent
    ↓
Reroute proposal (if needed)
    ↓
Admin approval required
```

---

## Use Cases

### 1. **Monitor Vehicle in Congestion Zone**

**Scenario**: Vehicle enters Downtown Congestion Zone

**What you see**:
- Vehicle marker moves into red dashed zone
- Zone popup shows "Max dwell time: 15 minutes"
- If vehicle stays > 15 min:
  - Backend emits `ProlongedStayInZone` event
  - Monitoring Agent attributes delay as "traffic_delay"
  - Exception Resolution Agent proposes reroute
  - Admin sees proposal in dashboard (future feature)

**Action**: 
- Click "Routes" button to see alternatives
- Compare ROUTE_002 (Inner City, avoids congestion)
- Approve reroute if beneficial

### 2. **Check Route Restrictions**

**Scenario**: Planning route for heavy truck

**What you see**:
- Toggle "Routes" ON
- See 3 routes: Blue (FASTEST), Green (SAFE), Purple (HEAVY_VEHICLE)
- Click ROUTE_001 (Main Highway):
  - "Suitable for: mini-truck, truck, heavy-truck"
  - "Max height: 4.5m, Max weight: 25000kg"
- Click ROUTE_002 (Inner City):
  - "Suitable for: mini-truck, truck"
  - "Max height: 3.5m" ← Heavy truck won't fit!
- Click ROUTE_003 (Heavy Vehicle Bypass):
  - "Suitable for: heavy-truck, trailer"
  - "Max height: 5.0m, Max weight: 40000kg" ← Perfect!

**Action**:
- Assign ROUTE_003 to heavy truck shipment
- Avoid restriction violations

### 3. **Investigate Warehouse Delay**

**Scenario**: Vehicle stuck at warehouse > 60 minutes

**What you see**:
- Vehicle marker inside green warehouse zone
- Zone popup shows "Max dwell time: 60 minutes"
- After 60 min:
  - Backend emits `ProlongedStayInZone` event
  - Monitoring Agent attributes delay as "warehouse_delay"
  - Reason: "Vehicle delayed at warehouse 'Main Warehouse Zone' for 75 minutes (expected: 60 min)"

**Action**:
- Contact warehouse manager
- Investigate loading delay
- Update expected loading time if needed

### 4. **Avoid Restricted Zones**

**Scenario**: Planning route for 4.2m tall truck

**What you see**:
- Toggle "Geofence Zones" ON
- See orange zone: "Low Bridge Area"
- Click zone popup:
  - "Max height: 3.5m" ← Truck is too tall!
  - "Severity: HIGH"
- Toggle "Routes" ON
- See ROUTE_003 (Heavy Vehicle Bypass) avoids this zone

**Action**:
- Assign ROUTE_003 to avoid restriction
- Prevent violation and potential damage

---

## Configuration

### Adding New Geofence Zones

Edit `backend/api-server/src/config/geofences.config.json`:

```json
{
  "zone_id": "NEW_ZONE_001",
  "zone_name": "New Congestion Area",
  "zone_type": "CONGESTION_ZONE",
  "severity": "MEDIUM",
  "geometry": {
    "type": "polygon",
    "coordinates": [
      [28.6500, 77.2500],
      [28.6510, 77.2500],
      [28.6510, 77.2520],
      [28.6500, 77.2520],
      [28.6500, 77.2500]
    ]
  },
  "rules": {
    "speed_limit_kmph": 25,
    "max_dwell_time_minutes": 20,
    "active_hours": { "start": "08:00", "end": "20:00" },
    "active_days": ["MON", "TUE", "WED", "THU", "FRI"]
  }
}
```

Restart API server to apply changes.

### Adding New Routes

Edit `backend/api-server/src/config/routes.config.json`:

```json
{
  "route_id": "ROUTE_004",
  "route_name": "Scenic Route",
  "route_type": "SAFE",
  "waypoints": [
    {"lat": 28.6100, "lng": 77.2000, "name": "Start"},
    {"lat": 28.6200, "lng": 77.2100, "name": "Midpoint"},
    {"lat": 28.6300, "lng": 77.2200, "name": "End"}
  ],
  "characteristics": {
    "estimated_duration_minutes": 50,
    "estimated_distance_km": 20,
    "traffic_pattern": "LOW"
  }
}
```

Restart API server to apply changes.

---

## Troubleshooting

### Geofence Zones Not Showing

**Problem**: Zones don't appear on map

**Solutions**:
1. Check "Geofence Zones" button is active (blue)
2. Verify API server is running: `http://localhost:3000/api/geofences/config`
3. Check browser console for errors
4. Verify `geofences.config.json` is valid JSON
5. Restart API server

### Routes Not Showing

**Problem**: Routes don't appear on map

**Solutions**:
1. Click "Routes" button to toggle ON (should turn purple)
2. Verify API server is running: `http://localhost:3000/api/routes`
3. Check browser console for errors
4. Verify `routes.config.json` is valid JSON
5. Restart API server

### Vehicles Not Updating

**Problem**: Vehicle positions are stale

**Solutions**:
1. Check WebSocket connection in browser console
2. Verify tracking service is running
3. Check if driver app is sending location updates
4. Verify database has recent location records:
   ```sql
   SELECT * FROM tracking.vehicle_locations 
   ORDER BY timestamp DESC LIMIT 10;
   ```

### Map Not Loading

**Problem**: Map container is blank

**Solutions**:
1. Check browser console for Leaflet errors
2. Verify Leaflet CSS is loaded (check Network tab)
3. Clear browser cache
4. Check if OpenStreetMap tiles are loading
5. Try different browser

---

## Performance Considerations

### Large Number of Zones

- Zones are rendered once on load
- No performance impact from static zones
- Limit: ~50 zones recommended

### Large Number of Vehicles

- Vehicle markers update in real-time
- Performance degrades with >100 vehicles
- Consider clustering for large fleets (future enhancement)

### Route Polylines

- Routes are rendered once when toggled ON
- No performance impact from static routes
- Limit: ~10 routes recommended

---

## Future Enhancements (Phase-2+)

### Planned Features:

1. **Dynamic Geofence Updates**
   - Add/edit/delete zones without restart
   - Real-time zone updates via WebSocket

2. **Vehicle Clustering**
   - Group nearby vehicles into clusters
   - Improve performance with large fleets

3. **Heat Maps**
   - Show congestion intensity
   - Display delay hotspots

4. **Route Comparison**
   - Side-by-side route comparison
   - ETA impact visualization

5. **Historical Playback**
   - Replay vehicle movements
   - Analyze past delays

6. **Reroute Proposals on Map**
   - Show proposed route changes
   - Visual ETA impact comparison

7. **Zone Entry/Exit Notifications**
   - Real-time alerts when vehicle enters zone
   - Toast notifications for violations

8. **Custom Map Styles**
   - Dark mode
   - Satellite view
   - Traffic overlay

---

## API Endpoints Used

### Geofence Zones
```
GET /api/geofences/config
Response: {
  success: true,
  data: {
    geofences: [...],
    metadata: { total_zones, phase, note }
  }
}
```

### Routes
```
GET /api/routes
Response: {
  success: true,
  data: [
    { route_id, route_name, route_type, waypoints, characteristics }
  ]
}
```

### Vehicles
```
GET /api/vehicles
Response: {
  success: true,
  data: [
    { id, registrationNumber, type, currentLocation, driver }
  ]
}
```

### Warehouses
```
GET /api/warehouses
Response: {
  success: true,
  data: [
    { id, name, location, latitude, longitude }
  ]
}
```

---

## Summary

The map visualization provides a comprehensive view of:
- ✅ Static geofence zones (congestion, warehouse, restricted)
- ✅ Predefined routes (fastest, safe, heavy vehicle)
- ✅ Real-time vehicle positions
- ✅ Warehouse locations
- ✅ Interactive popups with details
- ✅ Toggle controls for layers
- ✅ Color-coded by type and severity

**Key Principle**: Maps are READ-ONLY visualization. All logic (detection, attribution, proposals) happens in the backend. Maps just display the results.

**Next Step**: Implement admin approval UI for reroute proposals (Phase-2).
