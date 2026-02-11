import { Outlet } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { LogOut } from 'lucide-react';

/**
 * DRIVER-ONLY LAYOUT
 * 
 * Simplified layout for drivers with:
 * - No sidebar navigation
 * - No access to other pages
 * - Simple logout button
 * - Full-screen dashboard
 */

export const DriverLayout = () => {
  const user = authService.getCurrentUser();

  const handleLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Simple top bar with logout only */}
      <div className="bg-white shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Driver Portal</h1>
            <p className="text-xs text-gray-500">{user?.name || 'Driver'}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Full-screen content - no sidebar */}
      <main className="w-full">
        <Outlet />
      </main>
    </div>
  );
};
