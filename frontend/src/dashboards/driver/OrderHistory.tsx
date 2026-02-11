import { useEffect, useState } from 'react';
import { Package, Calendar, MapPin, CheckCircle, Clock, History } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';

interface HistoricalOrder {
  id: string;
  shipmentId: string;
  destination: string;
  address: string;
  deliveredAt: string;
  paymentMode: 'cod' | 'online';
  items: Array<{ productName: string; quantity: number; unit: string }>;
  status: 'delivered' | 'cancelled';
}

interface OrderHistoryProps {
  onOpenMenu: () => void;
}

export const OrderHistory = ({ onOpenMenu }: OrderHistoryProps) => {
  const [orders, setOrders] = useState<HistoricalOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrderHistory();
  }, []);

  const loadOrderHistory = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      // const response = await api.get('/shipments/history?driverId=current');
      
      // Mock data
      const mockHistory: HistoricalOrder[] = [
        {
          id: '1',
          shipmentId: 'SHP-001-ABC',
          destination: 'Agarwal Traders',
          address: '123 MG Road, Mumbai, Maharashtra 400001',
          deliveredAt: '2024-02-10T14:30:00Z',
          paymentMode: 'cod',
          items: [
            { productName: 'Rice Bags', quantity: 50, unit: 'kg' },
            { productName: 'Wheat Flour', quantity: 30, unit: 'kg' },
          ],
          status: 'delivered',
        },
        {
          id: '2',
          shipmentId: 'SHP-002-DEF',
          destination: 'Kumar Enterprises',
          address: '456 Park Street, Bangalore, Karnataka 560001',
          deliveredAt: '2024-02-09T11:15:00Z',
          paymentMode: 'online',
          items: [
            { productName: 'Sugar', quantity: 100, unit: 'kg' },
          ],
          status: 'delivered',
        },
        {
          id: '3',
          shipmentId: 'SHP-003-GHI',
          destination: 'Sharma Wholesale',
          address: '789 Ring Road, Delhi, Delhi 110001',
          deliveredAt: '2024-02-08T16:45:00Z',
          paymentMode: 'cod',
          items: [
            { productName: 'Cooking Oil', quantity: 20, unit: 'liters' },
            { productName: 'Spices Mix', quantity: 15, unit: 'kg' },
          ],
          status: 'delivered',
        },
      ];

      setOrders(mockHistory);
    } catch (error) {
      console.error('Failed to load order history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-text-muted">Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#5D4A3A] pb-20">
      {/* Header */}
      <div className="bg-[#5D4A3A] shadow-lg sticky top-0 z-10">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-7 w-7 text-[#FFF3E6]" />
              <div>
                <h1 className="text-2xl font-bold text-[#FFF3E6]">Order History</h1>
                <p className="text-[#FFF3E6]/70 text-sm">Your completed deliveries</p>
              </div>
            </div>
            <button 
              onClick={onOpenMenu}
              className="text-white p-2 hover:bg-white/10 rounded-lg transition-all"
              aria-label="Open menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="p-4 -mt-8">
        <div className="bg-green-600 rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">Total Completed</p>
              <p className="text-4xl font-bold text-white mt-1">{orders.length}</p>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
              <CheckCircle className="h-10 w-10 text-white" />
            </div>
          </div>
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FFF3E6] rounded-2xl p-8 text-center">
              <Package className="h-16 w-16 text-[#5D4A3A] mx-auto mb-4 opacity-50" />
              <p className="text-[#5D4A3A]">No delivery history yet</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-[#FFF3E6] rounded-2xl shadow-lg p-5 hover:shadow-xl transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Package className="h-5 w-5 text-[#FF9F1C]" />
                      <span className="font-mono text-sm text-[#5D4A3A]">
                        {order.shipmentId}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-[#2B1E14]">{order.destination}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                    <CheckCircle className="h-3 w-3" />
                    Delivered
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Delivery Time */}
                  <div className="flex items-start gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-[#5D4A3A] mt-0.5 flex-shrink-0" />
                    <span className="text-[#5D4A3A]">{formatDate(order.deliveredAt)}</span>
                  </div>

                  {/* Address */}
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-[#5D4A3A] mt-0.5 flex-shrink-0" />
                    <span className="text-[#5D4A3A]">{order.address}</span>
                  </div>

                  {/* Items */}
                  <div className="bg-[#FFD9A8]/30 rounded-lg p-3 mt-3">
                    <p className="text-xs font-semibold text-[#5D4A3A] mb-2">Items Delivered:</p>
                    <div className="space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-[#2B1E14]">{item.productName}</span>
                          <span className="text-[#5D4A3A] font-medium">
                            {item.quantity} {item.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment Mode */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#FFD9A8]">
                    <span className="text-sm text-[#5D4A3A]">Payment Mode</span>
                    <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                      order.paymentMode === 'cod'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {order.paymentMode === 'cod' ? 'Cash on Delivery' : 'Online Paid'}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
