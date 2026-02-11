# Driver Dashboard

## Overview
Mobile-first dashboard for delivery drivers. Foolproof design that answers 4 critical questions.

## The 4 Questions

1. **What do I have to deliver?** → OrdersList
2. **Where do I go?** → DeliveryView + Map
3. **How do I collect payment?** → Payment Mode Badge
4. **What do I tap when done?** → DriverActions

## Components

### DriverDashboard.tsx
Main dashboard component. Shows stats and orders list. Switches to delivery view when order selected.

**State Management**:
- `orders`: List of assigned deliveries
- `selectedOrder`: Currently viewing order
- `stats`: Total, pending, completed counts

**API Integration Points**:
```typescript
// Load orders
GET /api/shipments?driverId=current

// Start trip
POST /api/shipments/{id}/start

// Complete delivery
POST /api/shipments/{id}/complete

// Report issue
POST /api/shipments/{id}/report-exception
```

### OrdersList.tsx
Scrollable list of today's deliveries.

**Props**:
- `orders`: Array of Order objects
- `onSelectOrder`: Callback when order tapped

**Features**:
- Priority badges (low/medium/high)
- Payment mode badges (COD/Online)
- Status indicators
- Tap to view details

### DeliveryView.tsx
Full-screen view of single delivery.

**Props**:
- `order`: Order object with all details
- `onBack`: Return to orders list
- `onStartTrip`: Start delivery
- `onCompleteDelivery`: Mark as delivered
- `onReportIssue`: Report problem

**Features**:
- Map at top
- Destination card
- Payment collection card (prominent)
- Items list
- Special instructions
- Action buttons

### DriverMapView.tsx
Read-only map showing route to destination.

**Props**:
- `destination`: { latitude, longitude }
- `shipmentId`: Order ID

**TODO**: Integrate Leaflet or Google Maps

### DriverActions.tsx
Context-aware action buttons.

**Props**:
- `status`: Current delivery status
- `paymentMode`: 'cod' or 'online'
- `onStartTrip`: Start callback
- `onCompleteDelivery`: Complete callback
- `onReportIssue`: Issue callback

**Features**:
- Start Trip button (pending status)
- Mark as Delivered button (in progress)
- Report Issue button (always visible)
- COD confirmation modal
- Issue selection modal

### DriverNotifications.tsx
Toast notifications for important events.

**Features**:
- New order assigned
- Route updated
- Delivery acknowledged
- Auto-dismiss after 5 seconds

## Data Structure

```typescript
interface Order {
  id: string;
  shipmentId: string;
  destination: string;
  address: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'delivered';
  paymentMode: 'cod' | 'online';  // CRITICAL
  items: Array<{
    productName: string;
    quantity: number;
    unit: string;
  }>;
  deliveryInstructions?: string;
  deliveryAddress: {
    latitude: number;
    longitude: number;
  };
}
```

## Design Rules

### Mobile-First
- Minimum touch target: 44px × 44px
- Primary buttons: 64px height
- Large fonts (text-lg, text-xl)
- High contrast colors
- Thumb-friendly placement

### Payment Mode Visibility
**CRITICAL**: Payment mode must be impossible to miss
- COD: Green badge with 💵 icon
- Online: Blue badge with 💳 icon
- Shown in both list and detail views
- Confirmation required for COD

### No Business Logic
- All calculations via API
- No price display
- No invoice handling
- No route optimization
- Maps are read-only

### One Primary Action
Each screen has ONE clear primary action:
- Orders list → Tap to view
- Delivery view (pending) → Start Trip
- Delivery view (in progress) → Mark as Delivered

## Testing

### Login as Driver
```
Email: varunmundhada555@gmail.com
Password: Varun@12345
```

### Test Flow
1. See orders list with stats
2. Tap order → see details
3. Check payment mode (COD/Online)
4. Tap "Start Trip"
5. Tap "Mark as Delivered"
6. If COD → confirm cash collection
7. Tap "Report Issue" → select type

## API Integration

Replace mock data in `DriverDashboard.tsx`:

```typescript
// Current (mock)
const mockOrders: Order[] = [...];
setOrders(mockOrders);

// Replace with
const response = await api.get('/shipments?driverId=current');
setOrders(response.data.data.shipments);
```

## Map Integration

Replace placeholder in `DriverMapView.tsx`:

```typescript
// Add Leaflet or Google Maps
import L from 'leaflet';

useEffect(() => {
  const map = L.map(mapRef.current).setView(
    [destination.latitude, destination.longitude],
    13
  );
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
  L.marker([destination.latitude, destination.longitude]).addTo(map);
}, [destination]);
```

## Ownership

**Owners**: Varun & Tanvi

**Responsibilities**:
- Varun: API integration, map implementation, GPS tracking
- Tanvi: UI testing, mobile testing, user flow validation

## Status

✅ All components created
✅ Mobile-first design
✅ Payment mode visibility
✅ Foolproof actions
✅ API-ready structure
⏳ Pending: Real API integration
⏳ Pending: Map integration
⏳ Pending: GPS tracking

## Next Steps

1. Replace mock data with API calls
2. Integrate real map (Leaflet/Google Maps)
3. Add GPS location tracking
4. Test on mobile device
5. Add photo capture for proof of delivery
6. Connect to WebSocket for real-time notifications
