import { useEffect, useState } from 'react';
import { Package, CheckCircle, Clock } from 'lucide-react';
import { OrdersList } from './OrdersList';
import { DeliveryView } from './DeliveryView';
import { DriverNotifications } from './DriverNotifications';
import { DriverSidebar } from './DriverSidebar';
import { OrderHistory } from './OrderHistory';
import { TotalPayments } from './TotalPayments';
import { toastService } from '../../services/toast.service';

/**
 * MOBILE-FIRST DRIVER DASHBOARD
 * 
 * Answers 4 critical questions:
 * 1. What do I have to deliver? → OrdersList
 * 2. Where do I go? → DeliveryView with Map
 * 3. How do I collect payment? → Payment Mode Badge
 * 4. What do I tap when done? → DriverActions
 * 
 * ZERO business logic - all via APIs
 * Maps are read-only visualization
 * Mobile-first, thumb-friendly UI
 */

interface Order {
  id: string;
  shipmentId: string;
  destination: string;
  address: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'delivered';
  paymentMode: 'cod' | 'online';
  items: Array<{ productName: string; quantity: number; unit: string }>;
  deliveryInstructions?: string;
  deliveryAddress: {
    latitude: number;
    longitude: number;
  };
}

export const DriverDashboard = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'home' | 'history' | 'payments'>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
  });

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call to get driver's assigned shipments
      // const response = await api.get('/shipments?driverId=current');
      
      // Mock data for now
      const mockOrders: Order[] = [
        {
          id: '1',
          shipmentId: 'SHP-001-ABC',
          destination: 'Agarwal Traders',
          address: '123 MG Road, Mumbai, Maharashtra 400001',
          priority: 'high',
          status: 'pending',
          paymentMode: 'cod',
          items: [
            { productName: 'Rice Bags', quantity: 50, unit: 'kg' },
            { productName: 'Wheat Flour', quantity: 30, unit: 'kg' },
          ],
          deliveryInstructions: 'Call before arrival. Deliver to back entrance.',
          deliveryAddress: {
            latitude: 19.0760,
            longitude: 72.8777,
          },
        },
        {
          id: '2',
          shipmentId: 'SHP-002-DEF',
          destination: 'Kumar Enterprises',
          address: '456 Park Street, Bangalore, Karnataka 560001',
          priority: 'medium',
          status: 'pending',
          paymentMode: 'online',
          items: [
            { productName: 'Sugar', quantity: 100, unit: 'kg' },
          ],
          deliveryAddress: {
            latitude: 12.9716,
            longitude: 77.5946,
          },
        },
      ];

      setOrders(mockOrders);
      
      // Calculate stats
      const total = mockOrders.length;
      const completed = mockOrders.filter(o => o.status === 'delivered').length;
      const pending = mockOrders.filter(o => o.status === 'pending').length;
      setStats({ total, completed, pending });
      
    } catch (error) {
      console.error('Failed to load orders:', error);
      toastService.error('Failed to load deliveries');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrip = async () => {
    if (!selectedOrder) return;
    
    try {
      // Get driver's current location
      const getCurrentLocation = (): Promise<{ latitude: number; longitude: number }> => {
        return new Promise((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported by your browser'));
            return;
          }

          navigator.geolocation.getCurrentPosition(
            (position) => {
              resolve({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              });
            },
            (error) => {
              reject(error);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0,
            }
          );
        });
      };

      // Request location permission and get current location
      toastService.success('Getting your current location...');
      const currentLocation = await getCurrentLocation();
      
      // Open Google Maps with navigation from current location to destination
      const origin = `${currentLocation.latitude},${currentLocation.longitude}`;
      const destination = `${selectedOrder.deliveryAddress.latitude},${selectedOrder.deliveryAddress.longitude}`;
      
      // Detect if user is on mobile or desktop
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      let mapsUrl;
      if (isMobile) {
        // For mobile devices, use the Google Maps app URL scheme
        // This will open the Google Maps app if installed, otherwise opens in browser
        mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
      } else {
        // For desktop, open Google Maps in a new tab
        mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
      }
      
      // Open Google Maps
      window.open(mapsUrl, '_blank');
      
      // Update order status to in_progress
      // TODO: API call to start trip with current location
      // await api.post(`/shipments/${selectedOrder.shipmentId}/start`, {
      //   startLocation: currentLocation,
      //   startTime: new Date().toISOString(),
      // });
      
      const updatedOrders = orders.map(o =>
        o.id === selectedOrder.id ? { ...o, status: 'in_progress' as const } : o
      );
      setOrders(updatedOrders);
      setSelectedOrder({ ...selectedOrder, status: 'in_progress' });
      toastService.success('Trip started - Opening navigation');
    } catch (error: any) {
      console.error('Failed to start trip:', error);
      
      if (error.code === 1) {
        // User denied location permission
        toastService.error('Location permission denied. Please enable location access to start navigation.');
      } else if (error.code === 2) {
        // Position unavailable
        toastService.error('Unable to get your location. Please check your GPS settings.');
      } else if (error.code === 3) {
        // Timeout
        toastService.error('Location request timed out. Please try again.');
      } else {
        toastService.error('Failed to start trip. Please try again.');
      }
    }
  };

  const handleCompleteDelivery = async () => {
    if (!selectedOrder) return;
    
    try {
      // TODO: API call to complete delivery
      // await api.post(`/shipments/${selectedOrder.shipmentId}/complete`, {
      //   deliveredAt: new Date().toISOString(),
      //   proofOfDelivery: { recipientName: 'Customer' },
      //   actualLocation: selectedOrder.deliveryAddress,
      // });
      
      const updatedOrders = orders.map(o =>
        o.id === selectedOrder.id ? { ...o, status: 'delivered' as const } : o
      );
      setOrders(updatedOrders);
      setSelectedOrder(null);
      toastService.success('Delivery completed successfully');
      
      // Refresh stats
      const completed = updatedOrders.filter(o => o.status === 'delivered').length;
      const pending = updatedOrders.filter(o => o.status === 'pending').length;
      setStats({ ...stats, completed, pending });
    } catch (error) {
      console.error('Failed to complete delivery:', error);
      toastService.error('Failed to complete delivery');
    }
  };

  const handleReportIssue = async () => {
    if (!selectedOrder) return;
    
    try {
      // TODO: API call to report exception
      // await api.post(`/shipments/${selectedOrder.shipmentId}/report-exception`, {
      //   exceptionType: 'delay',
      //   description: 'Issue reported by driver',
      //   severity: 'medium',
      // });
      
      toastService.success('Issue reported successfully');
    } catch (error) {
      console.error('Failed to report issue:', error);
      toastService.error('Failed to report issue');
    }
  };

  // Show delivery view if order is selected
  if (selectedOrder) {
    return (
      <>
        <DriverSidebar 
          currentView={currentView} 
          onViewChange={setCurrentView}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <DriverNotifications />
        <DeliveryView
          order={selectedOrder}
          onBack={() => setSelectedOrder(null)}
          onStartTrip={handleStartTrip}
          onCompleteDelivery={handleCompleteDelivery}
          onReportIssue={handleReportIssue}
          onOpenMenu={() => setSidebarOpen(true)}
        />
      </>
    );
  }

  // Show loading state
  if (loading) {
    return (
      <>
        <DriverSidebar 
          currentView={currentView} 
          onViewChange={setCurrentView}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-text-muted">Loading deliveries...</p>
          </div>
        </div>
      </>
    );
  }

  // Render different views based on currentView
  const renderView = () => {
    switch (currentView) {
      case 'history':
        return <OrderHistory onOpenMenu={() => setSidebarOpen(true)} />;
      case 'payments':
        return <TotalPayments onOpenMenu={() => setSidebarOpen(true)} />;
      case 'home':
      default:
        return (
          <div className="min-h-screen bg-[#5D4A3A]">
            {/* Header - Brown Background */}
            <div className="bg-[#5D4A3A] p-6 pb-4">
              <div className="flex items-center justify-between mb-6">
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-[#FFF3E6]">Driver Portal</h1>
                  <p className="text-[#FFF3E6]/70 text-sm">Varun Mundhada</p>
                </div>
                {/* Spacer for notification bell - keeps layout clean */}
                <div className="w-16"></div>
                <button 
                  onClick={() => setSidebarOpen(true)}
                  className="text-white p-2 hover:bg-white/10 rounded-lg transition-all"
                  aria-label="Open menu"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>

              {/* My Deliveries Card */}
              <div className="bg-[#FFF3E6] rounded-2xl p-5 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="text-[#FF9F1C]">
                      <Package className="h-7 w-7" />
                    </div>
                    <h2 className="text-xl font-bold text-[#2B1E14]">My Deliveries</h2>
                  </div>
                  <div className="flex items-center gap-2 text-[#5D4A3A]">
                    <span className="text-sm font-medium">
                      {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
                <p className="text-[#5D4A3A] text-sm">Today's schedule</p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-3">
                {/* Total */}
                <div className="bg-[#FFF3E6] rounded-2xl p-4 text-center">
                  <div className="bg-[#FFD9A8] rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3">
                    <Package className="h-7 w-7 text-[#5D4A3A]" />
                  </div>
                  <p className="text-3xl font-bold text-[#2B1E14]">{stats.total}</p>
                  <p className="text-sm text-[#5D4A3A] mt-1">Total</p>
                </div>

                {/* Pending */}
                <div className="bg-[#FFF3E6] rounded-2xl p-4 text-center">
                  <div className="bg-[#FFD9A8] rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3">
                    <Clock className="h-7 w-7 text-[#5D4A3A]" />
                  </div>
                  <p className="text-3xl font-bold text-[#2B1E14]">{stats.pending}</p>
                  <p className="text-sm text-[#5D4A3A] mt-1">Pending</p>
                </div>

                {/* Done */}
                <div className="bg-[#FFF3E6] rounded-2xl p-4 text-center">
                  <div className="bg-[#D4C4B0] rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="h-7 w-7 text-[#5D4A3A]" />
                  </div>
                  <p className="text-3xl font-bold text-[#2B1E14]">{stats.completed}</p>
                  <p className="text-sm text-[#5D4A3A] mt-1">Done</p>
                </div>
              </div>
            </div>

            {/* Orders List */}
            <div className="p-4 pt-0">
              <OrdersList
                orders={orders}
                onSelectOrder={setSelectedOrder}
              />
            </div>
          </div>
        );
    }
  };

  // Main dashboard view
  return (
    <>
      <DriverSidebar 
        currentView={currentView} 
        onViewChange={setCurrentView}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <DriverNotifications />
      {renderView()}
    </>
  );
};
