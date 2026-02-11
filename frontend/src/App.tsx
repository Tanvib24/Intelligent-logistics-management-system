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

function App() {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  useEffect(() => {
    const unsubscribe = toastService.subscribe(setToasts);
    return unsubscribe;
  }, []);

  // Check if user is a driver
  const user = authService.getCurrentUser();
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
            <Route index element={<Dashboard />} />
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
            <Route index element={<Dashboard />} />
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
