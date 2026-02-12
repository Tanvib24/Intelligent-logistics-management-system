import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Shipments } from './pages/Shipments';
import { Vehicles } from './pages/Vehicles';
import { Drivers } from './pages/Drivers';
import { Warehouses } from './pages/Warehouses';
import { Tracking } from './pages/Tracking';
import { Layout } from './components/layout/Layout';
import { DriverLayout } from './components/layout/DriverLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/ui/ToastContainer';
import { toastService } from './services/toast.service';
import { ToastData } from './components/ui/Toast';
import { authService } from './services/auth.service';
import { 
  AdminDashboard, 
  SuperAdminDashboard, 
  MsmeSellerDashboard, 
  MsmeBuyerDashboard, 
  DriverDashboard 
} from './dashboards';

// Role-based dashboard component selector
const RoleDashboard = () => {
  const user = authService.getCurrentUser();
  
  switch (user?.role) {
    case 'Driver':
      return <DriverDashboard />;
    case 'Admin':
      return <AdminDashboard />;
    case 'Super_Admin':
      return <SuperAdminDashboard />;
    case 'MSME_Seller':
      return <MsmeSellerDashboard />;
    case 'MSME_Buyer':
      return <MsmeBuyerDashboard />;
    default:
      return <Dashboard />;
  }
};

function App() {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [user, setUser] = useState(authService.getCurrentUser());

  useEffect(() => {
    const unsubscribe = toastService.subscribe(setToasts);
    return unsubscribe;
  }, []);

  // Update user state when component mounts or when localStorage changes
  useEffect(() => {
    const handleStorageChange = () => {
      setUser(authService.getCurrentUser());
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Check if user is a driver
  const isDriver = user?.role === 'Driver';

  return (
    <BrowserRouter>
      <ToastContainer toasts={toasts} onDismiss={(id) => toastService.dismiss(id)} />
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Driver-only routes - no sidebar, only dashboard */}
        {isDriver ? (
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DriverLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RoleDashboard />} />
            {/* Redirect any other route to dashboard for drivers */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        ) : (
          /* Regular routes with sidebar for non-drivers */
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RoleDashboard />} />
            <Route path="shipments" element={<Shipments />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="drivers" element={<Drivers />} />
            <Route path="warehouses" element={<Warehouses />} />
            <Route path="tracking" element={<Tracking />} />
          </Route>
        )}
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
