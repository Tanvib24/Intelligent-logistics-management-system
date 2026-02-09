# Role-Based Dashboard Architecture

## Overview
This folder contains role-specific dashboards for parallel team development. Each role has its own dashboard with appropriate features and permissions.

## Folder Structure

```
dashboards/
├── shared/              # Shared components (all teams can use)
│   ├── Layout.tsx       # Common layout wrapper
│   ├── Sidebar.tsx      # Role-aware navigation
│   ├── Topbar.tsx       # Header with user info
│   ├── RoleGuard.tsx    # Permission checking
│   ├── MapView.tsx      # Read-only map component
│   ├── api.ts           # Shared API utilities
│   └── index.ts         # Exports
│
├── admin/               # Admin dashboard (Maheen)
│   └── AdminDashboard.tsx
│
├── super_admin/         # Super Admin dashboard (Maheen)
│   └── SuperAdminDashboard.tsx
│
├── msme_seller/         # MSME Seller dashboard (Atharv)
│   └── MsmeSellerDashboard.tsx
│
├── msme_buyer/          # MSME Buyer dashboard (Tanvi)
│   └── MsmeBuyerDashboard.tsx
│
├── driver/              # Driver dashboard (Varun & Tanvi)
│   └── DriverDashboard.tsx
│
├── index.ts             # Main exports
└── README.md            # This file
```

## Team Ownership

| Role | Owner(s) | Folder |
|------|----------|--------|
| Admin | Maheen | `admin/` |
| Super Admin | Maheen | `super_admin/` |
| MSME Seller | Atharv | `msme_seller/` |
| MSME Buyer | Tanvi | `msme_buyer/` |
| Driver | Varun & Tanvi | `driver/` |

## Architecture Principles

### 1. API-Only Frontend
- **NO business logic in frontend**
- All logic stays in backend
- Frontend only consumes APIs and displays data
- Use `dashboardApi` from `shared/api.ts` for all API calls

### 2. Read-Only Maps
- Maps are for display only
- No editing or interaction beyond viewing
- Use `<MapView readonly={true} />` component

### 3. Mobile Responsive
- All dashboards must work on mobile
- Use Tailwind responsive classes (`sm:`, `md:`, `lg:`)
- Test on different screen sizes

### 4. Shared Components
- Reuse components from `shared/` folder
- Don't duplicate code across roles
- Extend shared components if needed

## Usage

### Import a Dashboard
```tsx
import { AdminDashboard } from '@/dashboards';
```

### Use RoleGuard
```tsx
import { RoleGuard } from '@/dashboards/shared';

<RoleGuard allowedRoles={['Admin', 'Super_Admin']}>
  <AdminDashboard />
</RoleGuard>
```

### Use Shared API
```tsx
import { dashboardApi } from '@/dashboards/shared';

const stats = await dashboardApi.getStats();
const shipments = await dashboardApi.getShipments({ status: 'active' });
```

### Use MapView
```tsx
import { MapView } from '@/dashboards/shared';

<MapView 
  readonly={true}
  center={[20.5937, 78.9629]}
  zoom={5}
  markers={[
    { id: '1', position: [20.5, 78.9], label: 'Warehouse' }
  ]}
/>
```

## Development Guidelines

### For Your Role Folder
1. **Work only in your assigned folder**
2. **Don't modify other team's folders**
3. **Use shared components** - don't reinvent the wheel
4. **Follow mobile-first approach**
5. **Keep it simple** - API calls → display data

### Adding New Features
1. Check if shared component exists
2. If not, consider adding to `shared/` for reuse
3. Implement in your role folder
4. Test on mobile and desktop
5. Ensure API-only approach (no business logic)

### API Integration
```tsx
// ✅ GOOD - API only
const loadData = async () => {
  const response = await dashboardApi.getShipments();
  setShipments(response.data.data);
};

// ❌ BAD - Business logic in frontend
const loadData = async () => {
  const response = await dashboardApi.getShipments();
  const filtered = response.data.data.filter(s => {
    // Complex filtering logic
  });
  setShipments(filtered);
};
```

## Next Steps

### Immediate Tasks
1. **Maheen**: Implement Admin & Super Admin dashboards
2. **Atharv**: Implement MSME Seller dashboard
3. **Tanvi**: Implement MSME Buyer dashboard
4. **Varun & Tanvi**: Implement Driver dashboard

### Features to Add
- [ ] Real-time data updates
- [ ] Notifications
- [ ] Export functionality
- [ ] Advanced filtering
- [ ] Role-specific actions
- [ ] Mobile app views

## Questions?
Contact the team lead or check existing implementations in `shared/` folder for examples.
