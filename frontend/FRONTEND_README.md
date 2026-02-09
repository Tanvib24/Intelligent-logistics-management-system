# MSME Smart Logistics - Frontend Application

A modern, responsive web application for managing logistics operations built with React, TypeScript, and Tailwind CSS.

## Features

- **Authentication**: Secure login and registration system
- **Dashboard**: Real-time overview of logistics operations with key metrics
- **Shipment Management**: Track and manage shipments with detailed status updates
- **Vehicle Management**: Monitor vehicle fleet status and availability
- **Driver Management**: Manage driver information and availability
- **Warehouse Management**: Track warehouse capacity and utilization

## Tech Stack

- **React 19** - UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Lucide React** - Beautiful icon library

## Project Structure

```
src/
├── components/
│   ├── layout/
│   │   ├── Layout.tsx       # Main layout wrapper
│   │   ├── Navbar.tsx       # Top navigation bar
│   │   └── Sidebar.tsx      # Side navigation menu
│   ├── ui/
│   │   ├── Button.tsx       # Reusable button component
│   │   ├── Card.tsx         # Card components
│   │   └── Input.tsx        # Input field component
│   └── ProtectedRoute.tsx   # Route protection wrapper
├── pages/
│   ├── Dashboard.tsx        # Main dashboard
│   ├── Login.tsx            # Login page
│   ├── Register.tsx         # Registration page
│   ├── Shipments.tsx        # Shipments management
│   ├── Vehicles.tsx         # Vehicles management
│   ├── Drivers.tsx          # Drivers management
│   └── Warehouses.tsx       # Warehouses management
├── services/
│   ├── api.ts               # Axios instance with interceptors
│   └── auth.service.ts      # Authentication service
├── types/
│   └── index.ts             # TypeScript type definitions
├── App.tsx                  # Main app component with routing
└── main.tsx                 # Application entry point
```

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Backend API server running on http://localhost:3000

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
Create a `.env` file in the frontend directory:
```env
VITE_API_URL=http://localhost:3000/api
```

### Development

Start the development server:
```bash
npm run dev
```

The application will be available at http://localhost:5173

### Build for Production

Build the application:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Features Overview

### Dashboard
- Real-time statistics for shipments, vehicles, and drivers
- Quick action buttons for common tasks
- Recent activity feed
- Visual metrics with color-coded status indicators

### Shipments
- List all shipments with tracking numbers
- Status indicators (pending, in transit, delivered, cancelled)
- Origin and destination information
- Current location tracking
- Estimated delivery dates

### Vehicles
- Vehicle fleet overview
- Status tracking (available, in use, maintenance)
- Capacity information
- Current location display

### Drivers
- Driver roster management
- Availability status
- Contact information
- License details

### Warehouses
- Warehouse capacity monitoring
- Utilization percentage with visual indicators
- Current stock levels
- Location information

## API Integration

The frontend communicates with the backend API through the following endpoints:

- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - User registration
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/shipments` - List shipments
- `GET /api/vehicles` - List vehicles
- `GET /api/drivers` - List drivers
- `GET /api/warehouses` - List warehouses

## Authentication

The application uses JWT token-based authentication:
- Tokens are stored in localStorage
- Automatic token injection in API requests
- Automatic redirect to login on 401 responses
- Protected routes require authentication

## Styling

The application uses Tailwind CSS for styling with:
- Custom color palette
- Responsive design for mobile, tablet, and desktop
- Consistent spacing and typography
- Accessible UI components

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Development Tips

1. **Hot Module Replacement**: Changes are reflected instantly during development
2. **TypeScript**: Full type safety across the application
3. **Component Reusability**: UI components are designed to be reusable
4. **API Error Handling**: Centralized error handling in axios interceptors

## Troubleshooting

### Port Already in Use
If port 5173 is already in use, Vite will automatically try the next available port.

### API Connection Issues
Ensure the backend server is running and the `VITE_API_URL` in `.env` is correct.

### Build Errors
Clear the node_modules and reinstall:
```bash
rm -rf node_modules package-lock.json
npm install
```

## Future Enhancements

- Real-time updates using WebSockets
- Advanced filtering and search
- Export functionality for reports
- Mobile app version
- Offline support
- Push notifications
