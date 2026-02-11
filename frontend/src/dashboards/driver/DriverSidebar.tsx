import { Home, History, DollarSign } from 'lucide-react';

interface DriverSidebarProps {
  currentView: 'home' | 'history' | 'payments';
  onViewChange: (view: 'home' | 'history' | 'payments') => void;
  isOpen: boolean;
  onClose: () => void;
}

export const DriverSidebar = ({ currentView, onViewChange, isOpen, onClose }: DriverSidebarProps) => {
  const handleNavigation = (view: 'home' | 'history' | 'payments') => {
    onViewChange(view);
    onClose();
  };

  const menuItems = [
    { id: 'home' as const, label: 'My Deliveries', icon: Home },
    { id: 'history' as const, label: 'Order History', icon: History },
    { id: 'payments' as const, label: 'Total Payments', icon: DollarSign },
  ];

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#2B1E14]/50 z-40 animate-fadeIn"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-72 bg-[#FFF3E6] shadow-2xl z-50 transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ backgroundColor: '#FFF3E6' }}
      >
        <div className="p-6 pt-20">
          <h2 className="text-xl font-bold text-[#2B1E14] mb-6">Driver Menu</h2>
          
          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all touch-target ${
                    isActive
                      ? 'bg-[#FF9F1C] text-[#2B1E14] font-semibold shadow-md'
                      : 'text-[#2B1E14] hover:bg-[#FFD9A8]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
};
