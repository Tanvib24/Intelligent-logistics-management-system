# Map-Based Shipment Creation & Live Tracking - Implementation Plan

## Overview

Implement interactive map features for shipment creation and live tracking with role-based access control. Maps are READ-ONLY for logic, INTERACTIVE for user input only.

---

## Core Principles

### ✅ MUST DO:
- Maps consume backend APIs only
- All business logic in backend
- Respect RBAC (Role-Based Access Control)
- Use backend as source of truth
- Keep Phase-1 scope only

### ❌ MUST NOT DO:
- Add new DB tables
- Add routing logic to frontend
- Auto-reroute shipments
- Bypass backend APIs
- Calculate routes in frontend
- Detect congestion in frontend
- Trigger events from frontend

---

## Role-Based Map Visibility

### Super Admin
**Can View:**
- All active shipments (across all MSMEs)
- All truck locations
- Congestion zones
- Geofence overlays

**Cannot Do:**
- Create shipments

### Admin / MSME Seller
**Can View:**
- Shipments belonging to their MSME only
- Truck locations for their shipments
- Congestion zones
- Geofence overlays

**Can Do:**
- Create new shipments
- Select origin & destination via:
  - Manual address input
  - Map pinning (click to drop pin)
- View live truck tracking
- View ETA and status

### MSME Buyer
**Can View:**
- Shipments destined to them only
- Truck location for their shipments
- ETA and status

**Cannot Do:**
- Create shipments
- Reroute shipments
- View other shipments

---

## Implementation Steps

### Step 1: Design Map UI Behavior Per Role

#### 1.1 Create Role-Based Map Wrapper Component
**File**: `frontend/src/components/map/RoleBasedMapView.tsx`

Features:
- Detects user role from auth context
- Filters shipments based on role
- Shows/hides "Create Shipment" button based on role
- Applies appropriate map controls

#### 1.2 Update Tracking Page for Role-Based Views
**File**: `frontend/src/pages/Tracking.tsx`

Changes:
- Use RoleBasedMapView instead of direct MapComponent
- Filter data based on user role
- Show appropriate UI controls

### Step 2: Implement Map-Based Location Selection

#### 2.1 Create Location Picker Component
**File**: `frontend/src/components/map/LocationPicker.tsx`

Features:
- **Option 1: Manual Address Input**
  - Text input field
  - Backend geocodes address → lat/lng
  - Display result on map

- **Option 2: Map Pinning**
  - Click map to drop pin
  - Reverse geocode lat/lng → address
  - Display address in form

Both options generate same payload:
```typescript
{
  address: string,
  latitude: number,
  longitude: number
}
```

#### 2.2 Create Enhanced Shipment Form with Map
**File**: `frontend/src/components/forms/ShipmentFormWithMap.tsx`

Features:
- Extends existing ShipmentForm
- Adds LocationPicker for origin
- Adds LocationPicker for destination
- Toggle between manual input and map pinning
- Preview selected locations on map

#### 2.3 Add Geocoding Service
**File**: `frontend/src/services/geocoding.service.ts`

Functions:
- `geocodeAddress(address: string)` → `{ lat, lng }`
- `reverseGeocode(lat: number, lng: number)` → `address`

Uses Leaflet Nominatim (OpenStreetMap) for geocoding (free, no API key needed)

### Step 3: Wire Map Views to Live Shipment Tracking APIs

#### 3.1 Create Shipment Tracking Map Component
**File**: `frontend/src/components/map/ShipmentTrackingMap.tsx`

Features:
- Display single shipment on map
- Show origin pin (green)
- Show destination pin (red)
- Show truck current location (blue, animated)
- Show route polyline (if available)
- Show geofence zones
- Real-time updates via WebSocket
- Status color coding:
  - Green: On-time
  - Yellow: At-risk
  - Red: Delayed

#### 3.2 Create Shipment Detail Page with Live Map
**File**: `frontend/src/pages/ShipmentDetail.tsx`

Features:
- Shipment information panel
- Live tracking map
- ETA display
- Status updates
- Delay attribution (if any)
- Reroute proposals (if any, admin only)

#### 3.3 Update Shipments List with Map Preview
**File**: `frontend/src/pages/Shipments.tsx`

Changes:
- Add "Track on Map" button for each shipment
- Opens ShipmentDetail page with live map
- Filter shipments by role

---

## Technical Implementation Details

### Frontend Components Structure

```
frontend/src/
├── components/
│   ├── map/
│   │   ├── MapComponent.tsx (existing, enhanced)
│   │   ├── RoleBasedMapView.tsx (NEW)
│   │   ├── LocationPicker.tsx (NEW)
│   │   ├── ShipmentTrackingMap.tsx (NEW)
│   │   └── MapPinMarker.tsx (NEW)
│   └── forms/
│       ├── ShipmentForm.tsx (existing)
│       └── ShipmentFormWithMap.tsx (NEW)
├── pages/
│   ├── Tracking.tsx (update for RBAC)
│   ├── Shipments.tsx (update with map links)
│   └── ShipmentDetail.tsx (NEW)
├── services/
│   ├── geocoding.service.ts (NEW)
│   └── shipment-tracking.service.ts (NEW)
└── hooks/
    ├── useUserRole.ts (NEW)
    └── useShipmentTracking.ts (NEW)
```

### Backend API Endpoints (Existing, No Changes)

```
POST /api/shipments
  - Create shipment with lat/lng
  - Body: { origin: { address, latitude, longitude }, destination: { address, latitude, longitude }, ... }

GET /api/shipments
  - List shipments (filtered by role)
  - Query: ?status=active

GET /api/shipments/:id
  - Get shipment details
  - Includes current truck location

GET /api/tracking/shipment/:id
  - Get real-time tracking data
  - Returns: { currentLocation, eta, status, route }

WebSocket: /ws/tracking/:shipmentId
  - Real-time location updates
```

### Data Flow

```
User Action → Frontend Component → API Call → Backend Processing → Database → Event Emission → Agent Processing → WebSocket Update → Frontend Update
```

Example: Create Shipment with Map Pinning
```
1. User clicks map → Pin drops at (lat, lng)
2. Frontend calls reverseGeocode(lat, lng) → Gets address
3. User fills form, clicks "Create Shipment"
4. Frontend sends POST /api/shipments with { origin: { address, lat, lng }, destination: { address, lat, lng } }
5. Backend validates, creates shipment in DB
6. Backend emits ShipmentCreated event
7. Monitoring Agent starts tracking
8. Frontend redirects to ShipmentDetail page
9. WebSocket connects for live updates
```

---

## Role-Based Filtering Logic

### Frontend (UI Level)
```typescript
// useUserRole.ts
export const useUserRole = () => {
  const user = authService.getCurrentUser();
  return {
    role: user.role,
    canCreateShipments: ['Admin', 'MSME_Seller'].includes(user.role),
    canViewAllShipments: user.role === 'Super_Admin',
    msmeId: user.msmeId
  };
};

// Filter shipments based on role
const filterShipmentsByRole = (shipments, user) => {
  if (user.role === 'Super_Admin') {
    return shipments; // View all
  }
  
  if (user.role === 'Admin' || user.role === 'MSME_Seller') {
    return shipments.filter(s => s.msmeId === user.msmeId); // View own MSME
  }
  
  if (user.role === 'MSME_Buyer') {
    return shipments.filter(s => s.buyerMsmeId === user.msmeId); // View destined to them
  }
  
  return [];
};
```

### Backend (API Level - Already Implemented)
Backend already filters by role in controllers. Frontend just displays what backend returns.

---

## Map Interaction Patterns

### Pattern 1: Manual Address Input
```
User Flow:
1. User types address in input field
2. User clicks "Find on Map" button
3. Frontend calls geocoding service
4. Map centers on location, shows pin
5. User confirms or adjusts pin
6. Address and lat/lng saved to form
```

### Pattern 2: Map Pinning
```
User Flow:
1. User clicks "Pick on Map" button
2. Map enters "pin mode" (cursor changes)
3. User clicks desired location on map
4. Pin drops, reverse geocoding starts
5. Address auto-fills in form
6. User can adjust pin or re-pick
7. Address and lat/lng saved to form
```

### Pattern 3: Live Tracking
```
User Flow:
1. User opens shipment detail page
2. Map loads with origin, destination, current location
3. WebSocket connects for real-time updates
4. Truck marker updates every 30-60 seconds
5. Route polyline shows path
6. Geofence zones overlay shows congestion
7. Status badge updates (on-time/delayed)
```

---

## UI/UX Design

### Location Picker UI
```
┌─────────────────────────────────────┐
│ Origin Location                     │
├─────────────────────────────────────┤
│ [Manual Input] [Pick on Map]       │ ← Toggle buttons
│                                     │
│ Address: [________________]         │ ← Manual input
│          [Find on Map]              │
│                                     │
│ OR                                  │
│                                     │
│ ┌─────────────────────────────┐   │
│ │                             │   │
│ │         MAP VIEW             │   │ ← Click to pin
│ │           📍                 │   │
│ │                             │   │
│ └─────────────────────────────┘   │
│                                     │
│ Selected: 123 Main St, Delhi       │
│ Lat: 28.6139, Lng: 77.2090         │
└─────────────────────────────────────┘
```

### Shipment Tracking Map UI
```
┌─────────────────────────────────────┐
│ Shipment #SH-12345                  │
│ Status: [On-Time] ETA: 2:30 PM      │
├─────────────────────────────────────┤
│ ┌─────────────────────────────┐   │
│ │  🟢 Origin                   │   │
│ │    ↓                         │   │
│ │    ├─────────────            │   │
│ │    │  🚛 Truck (moving)      │   │
│ │    ├─────────────            │   │
│ │    ↓                         │   │
│ │  🔴 Destination              │   │
│ │                              │   │
│ │  [Congestion Zone Overlay]   │   │
│ └─────────────────────────────┘   │
│                                     │
│ Last Update: 2 minutes ago          │
│ Speed: 45 km/h                      │
│ Distance Remaining: 12 km           │
└─────────────────────────────────────┘
```

---

## Implementation Priority

### Phase 1 (High Priority)
1. ✅ Create RoleBasedMapView component
2. ✅ Create LocationPicker component
3. ✅ Add geocoding service
4. ✅ Create ShipmentFormWithMap
5. ✅ Update Shipments page with "Track on Map" links

### Phase 2 (Medium Priority)
6. ✅ Create ShipmentTrackingMap component
7. ✅ Create ShipmentDetail page
8. ✅ Add WebSocket integration for live updates
9. ✅ Add role-based filtering

### Phase 3 (Low Priority)
10. ✅ Add map animations (truck movement)
11. ✅ Add status color coding
12. ✅ Add ETA countdown
13. ✅ Polish UI/UX

---

## Testing Checklist

### Role-Based Access
- [ ] Super Admin sees all shipments
- [ ] Admin sees only their MSME shipments
- [ ] MSME Seller sees only their MSME shipments
- [ ] MSME Buyer sees only shipments destined to them
- [ ] Create button hidden for Super Admin and MSME Buyer

### Location Selection
- [ ] Manual address input geocodes correctly
- [ ] Map pinning drops pin at clicked location
- [ ] Reverse geocoding fills address correctly
- [ ] Both methods generate same payload format
- [ ] Validation works for invalid addresses

### Live Tracking
- [ ] Map loads with correct origin/destination
- [ ] Truck marker shows current location
- [ ] WebSocket updates position in real-time
- [ ] Route polyline displays correctly
- [ ] Geofence zones overlay correctly
- [ ] Status updates reflect backend state

### Edge Cases
- [ ] No location permission (use manual input)
- [ ] Geocoding fails (show error, allow retry)
- [ ] WebSocket disconnects (show offline indicator)
- [ ] No active shipments (show empty state)
- [ ] Shipment completed (show final route)

---

## Success Criteria

### Functional
- ✅ Users can create shipments using map pinning
- ✅ Users can create shipments using manual address input
- ✅ Both methods produce identical backend payloads
- ✅ Live tracking shows real-time truck movement
- ✅ Role-based filtering works correctly
- ✅ Maps are read-only for logic (no frontend routing/detection)

### Non-Functional
- ✅ Map loads in < 2 seconds
- ✅ Location updates appear within 5 seconds
- ✅ No business logic in frontend
- ✅ All decisions made by backend/agents
- ✅ RBAC enforced at API level

---

## Next Steps

1. Start with RoleBasedMapView component
2. Implement LocationPicker with both input methods
3. Create ShipmentFormWithMap
4. Add ShipmentTrackingMap for live tracking
5. Wire everything to existing backend APIs
6. Test with different roles
7. Polish UI/UX

**Begin implementation now.**
