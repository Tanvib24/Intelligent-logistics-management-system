import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, Truck, Users, Warehouse, MapPin, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useEffect } from 'react';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/shipments', icon: Package, label: 'Shipments' },
  { path: '/vehicles', icon: Truck, label: 'Vehicles' },
  { path: '/drivers', icon: Users, label: 'Drivers' },
  { path: '/warehouses', icon: Warehouse, label: 'Warehouses' },
  { path: '/tracking', icon: MapPin, label: 'Tracking' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const location = useLocation();

  // Close sidebar on route change (mobile)
  useEffect(() => {
    onClose();
  }, [location.pathname, onClose]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden animate-fadeIn"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed lg:static inset-y-0 left-0 z-50 w-64 sm:w-72 bg-background-light border-r border-primary/20 transform transition-transform duration-300 ease-in-out lg:translate-x-0 shadow-2xl lg:shadow-none',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 lg:p-6 border-b border-primary/20">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center shadow-md">
              <Package className="h-6 w-6 text-text-dark" />
            </div>
            <div className="hidden sm:block">
              <h2 className="text-lg font-bold text-text">MSME</h2>
              <p className="text-xs text-text-muted">Logistics</p>
            </div>
          </div>
          
          {/* Mobile close button */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-md text-text-muted hover:text-text hover:bg-background-lighter focus:outline-none focus:ring-2 focus:ring-primary touch-target"
            aria-label="Close menu"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-4 px-3 sm:px-4 overflow-y-auto h-[calc(100vh-100px)]">
          <ul className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={clsx(
                      'flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 touch-target',
                      isActive
                        ? 'bg-primary text-text-dark shadow-md font-semibold'
                        : 'text-text-muted hover:bg-background-lighter hover:text-text hover:border-primary/30 border border-transparent'
                    )}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span className="font-medium text-sm sm:text-base">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
};
