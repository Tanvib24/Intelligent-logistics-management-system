# Dashboard Development - Team Guide

## 🎯 Quick Start for Each Team Member

### Maheen (Admin & Super Admin)

**Your Folders:**
- `frontend/src/dashboards/admin/`
- `frontend/src/dashboards/super_admin/`

**Your Files:**
- `AdminDashboard.tsx` - Full MSME management
- `SuperAdminDashboard.tsx` - System-wide overview

**What to Build:**
1. Admin Dashboard:
   - MSME stats (shipments, vehicles, drivers, warehouses)
   - Create/edit all resources
   - Analytics for your MSME
   - User management

2. Super Admin Dashboard:
   - System-wide stats (all MSMEs)
   - Manage all MSMEs
   - View all shipments
   - System health monitoring

**Start Here:**
```bash
code frontend/src/dashboards/admin/AdminDashboard.tsx
code frontend/src/dashboards/super_admin/SuperAdminDashboard.tsx
```

---

### Atharv (MSME Seller)

**Your Folder:**
- `frontend/src/dashboards/msme_seller/`

**Your File:**
- `MsmeSellerDashboard.tsx` - Shipment creation and management

**What to Build:**
1. Shipment Management:
   - Create new shipments
   - View active shipments
   - Track delivery status
   - Manage vehicles and drivers

2. Quick Actions:
   - "Create Shipment" button
   - "Assign Vehicle" button
   - "View Reports" button

**Start Here:**
```bash
code frontend/src/dashboards/msme_seller/MsmeSellerDashboard.tsx
```

**Reuse These:**
- `frontend/src/components/forms/ShipmentForm.tsx`
- `frontend/src/pages/Shipments.tsx` (for patterns)

---

### Tanvi (MSME Buyer & Driver)

**Your Folders:**
- `frontend/src/dashboards/msme_buyer/`
- `frontend/src/dashboards/driver/`

**Your Files:**
- `MsmeBuyerDashboard.tsx` - Track incoming orders
- `DriverDashboard.tsx` - Delivery management

**What to Build:**
1. Buyer Dashboard:
   - Track incoming shipments
   - View delivery status
   - Real-time map tracking (read-only)
   - Delivery notifications

2. Driver Dashboard:
   - View assigned deliveries
   - Navigation map (read-only)
   - Update delivery status
   - Route information

**Start Here:**
```bash
code frontend/src/dashboards/msme_buyer/MsmeBuyerDashboard.tsx
code frontend/src/dashboards/driver/DriverDashboard.tsx
```

**Reuse These:**
- `frontend/src/components/map/MapComponent.tsx`
- `frontend/src/pages/Tracking.tsx` (for patterns)

---

### Varun (Driver)

**Your Folder:**
- `frontend/src/dashboards/driver/`

**Your File:**
- `DriverDashboard.tsx` - Delivery management

**What to Build:**
1. Delivery View:
   - Today's deliveries list
   - Completed vs remaining
   - Navigation map (read-only)
   - Status update buttons

2. Quick Actions:
   - "Mark Delivered" button
   - "Report Issue" button
   - "View Route" button

**Start Here:**
```bash
code frontend/src/dashboards/driver/DriverDashboard.tsx
```

**Work With:** Tanvi (you're sharing this dashboard)

---

## 🛠️ Common Tasks

### Task 1: Add a Stats Card
```tsx
<Card>
  <CardContent className="p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600">Your Stat Name</p>
        <p className="text-3xl font-bold">{stats?.yourValue || 0}</p>
      </div>
      <YourIcon className="h-8 w-8 text-blue-600" />
    </div>
  </CardContent>
</Card>
```

### Task 2: Fetch Data from API
```tsx
import { dashboardApi } from '../shared/api';

const loadData = async () => {
  try {
    const response = await dashboardApi.getShipments();
    setShipments(response.data.data);
  } catch (error) {
    console.error('Failed to load:', error);
  }
};
```

### Task 3: Add a Map
```tsx
import { MapView } from '../shared/MapView';

<MapView 
  readonly={true}
  center={[20.5937, 78.9629]}
  markers={[
    { id: '1', position: [20.5, 78.9], label: 'Location' }
  ]}
/>
```

### Task 4: Add a List
```tsx
<Card>
  <CardHeader>
    <h2 className="text-lg font-semibold">Your List</h2>
  </CardHeader>
  <CardContent>
    <div className="space-y-4">
      {items.map(item => (
        <div key={item.id} className="p-4 bg-gray-50 rounded-lg">
          <p className="font-medium">{item.name}</p>
          <p className="text-sm text-gray-600">{item.status}</p>
        </div>
      ))}
    </div>
  </CardContent>
</Card>
```

## 📱 Mobile Responsive Checklist

### Use These Classes:
```tsx
// Grid layouts
className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"

// Text sizes
className="text-2xl sm:text-3xl"

// Padding
className="p-4 sm:p-6 lg:p-8"

// Hidden on mobile
className="hidden sm:block"

// Show only on mobile
className="block sm:hidden"
```

### Test On:
- [ ] Desktop (1920x1080)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)

## 🎨 Color Scheme

### Stats Cards:
- Blue: `text-blue-600`, `bg-blue-500`
- Green: `text-green-600`, `bg-green-500`
- Purple: `text-purple-600`, `bg-purple-500`
- Orange: `text-orange-600`, `bg-orange-500`

### Status Colors:
- Success: `text-green-600`, `bg-green-100`
- Warning: `text-yellow-600`, `bg-yellow-100`
- Error: `text-red-600`, `bg-red-100`
- Info: `text-blue-600`, `bg-blue-100`

## 🔍 Testing Your Dashboard

### 1. Start Services
```powershell
# Terminal 1 - API Server
cd msme-smart-logistics/backend/api-server
npm start

# Terminal 2 - Frontend
cd msme-smart-logistics/frontend
npm run dev
```

### 2. Login with Your Role
- Admin: Use your admin account
- Seller: Create test seller account
- Buyer: Create test buyer account
- Driver: Create test driver account

### 3. Check Your Dashboard
- Navigate to your dashboard route
- Verify stats load correctly
- Test all buttons and actions
- Check mobile responsiveness

## 🐛 Common Issues & Fixes

### Issue: "Cannot find module"
**Fix:** Check import paths
```tsx
// ✅ Correct
import { Layout } from '../shared/Layout';

// ❌ Wrong
import { Layout } from './shared/Layout';
```

### Issue: "API returns 403"
**Fix:** Check role permissions in backend routes

### Issue: "Map not showing"
**Fix:** Install leaflet
```bash
npm install leaflet react-leaflet
npm install -D @types/leaflet
```

### Issue: "Stats showing 0"
**Fix:** Check API response format
```tsx
// API returns: { success: true, data: { totalShipments: 10 } }
setStats(response.data.data); // ✅ Correct
setStats(response.data); // ❌ Wrong
```

## 📞 Communication

### Daily Standup Questions:
1. What dashboard feature did you work on yesterday?
2. What are you working on today?
3. Any blockers?

### Code Review:
- Review each other's PRs
- Check mobile responsiveness
- Verify API integration
- Test with real data

### Merge Strategy:
1. Work in your folder only
2. Don't modify shared components without discussion
3. Test before committing
4. Keep commits small and focused

## 🎯 Week 1 Goals

### Day 1-2: Setup & Basic Layout
- [ ] Understand folder structure
- [ ] Review skeleton code
- [ ] Add basic stats cards
- [ ] Test API integration

### Day 3-4: Core Features
- [ ] Implement main features for your role
- [ ] Add data tables/lists
- [ ] Integrate with existing APIs
- [ ] Handle loading states

### Day 5: Polish & Test
- [ ] Mobile responsiveness
- [ ] Error handling
- [ ] Loading states
- [ ] User feedback (toasts, etc.)

## 🚀 Ready to Start?

1. **Open your dashboard file**
2. **Review the skeleton code**
3. **Check the TODO comments**
4. **Start with one feature at a time**
5. **Test frequently**
6. **Ask for help when stuck**

**Good luck! 🎉**
