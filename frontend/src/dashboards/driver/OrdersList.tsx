import { Package, MapPin, DollarSign, CreditCard } from 'lucide-react';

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

interface OrdersListProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
}

const priorityColors = {
  low: 'bg-[#D4C4B0] text-[#5D4A3A]',
  medium: 'bg-[#FFD9A8] text-[#5D4A3A]',
  high: 'bg-[#C75F02] text-[#FFF3E6]',
};

const statusColors = {
  pending: 'bg-[#FFD9A8] text-[#5D4A3A]',
  in_progress: 'bg-yellow-500 text-[#2B1E14]',
  delivered: 'bg-green-500 text-[#FFF3E6]',
};

export const OrdersList = ({ orders, onSelectOrder }: OrdersListProps) => {
  if (orders.length === 0) {
    return (
      <div className="text-center py-16 bg-[#FFF3E6] rounded-2xl shadow-lg">
        <div className="bg-[#FFD9A8] rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4">
          <Package className="h-12 w-12 text-[#5D4A3A]" />
        </div>
        <p className="text-[#2B1E14] text-lg font-medium">No deliveries assigned</p>
        <p className="text-[#5D4A3A] text-sm mt-2">Check back later for new orders</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-4">
      {orders.map((order) => (
        <button
          key={order.id}
          onClick={() => onSelectOrder(order)}
          className="w-full bg-[#FFF3E6] rounded-2xl shadow-lg hover:shadow-2xl p-5 text-left transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        >
          {/* Header with Shipment ID and Priority Badge */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[#5D4A3A] bg-[#FFD9A8]/50 px-3 py-1 rounded-full">
                #{order.shipmentId}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${priorityColors[order.priority]}`}>
                {order.priority.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Destination Name */}
          <h3 className="font-bold text-lg text-[#2B1E14] mb-3">{order.destination}</h3>

          {/* Address with Icon */}
          <div className="flex items-start gap-3 mb-4 bg-[#FFD9A8]/30 rounded-xl p-3">
            <MapPin className="h-5 w-5 text-[#5D4A3A] mt-0.5 flex-shrink-0" />
            <p className="text-sm text-[#5D4A3A] font-medium">{order.address}</p>
          </div>

          {/* Payment Mode - PROMINENT */}
          <div className="mb-4">
            {order.paymentMode === 'cod' ? (
              <div className="bg-[#FFD9A8] rounded-xl p-4 flex items-center gap-3">
                <div className="bg-[#FF9F1C] rounded-full p-2">
                  <DollarSign className="h-6 w-6 text-[#2B1E14]" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-[#2B1E14] text-base">💵 Cash on Delivery</p>
                  <p className="text-[#5D4A3A] text-xs font-medium">Collect payment from customer</p>
                </div>
              </div>
            ) : (
              <div className="bg-[#FFD9A8] rounded-xl p-4 flex items-center gap-3">
                <div className="bg-[#FF9F1C] rounded-full p-2">
                  <CreditCard className="h-6 w-6 text-[#2B1E14]" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-[#2B1E14] text-base">💳 Online Paid</p>
                  <p className="text-[#5D4A3A] text-xs font-medium">No payment required</p>
                </div>
              </div>
            )}
          </div>

          {/* Status and Action */}
          <div className="flex items-center justify-between pt-3 border-t border-[#FFD9A8]">
            <span className={`px-4 py-2 rounded-full text-xs font-bold ${statusColors[order.status]}`}>
              {order.status.replace('_', ' ').toUpperCase()}
            </span>
            <div className="flex items-center gap-2 text-[#5D4A3A] font-bold text-sm">
              <span>View Details</span>
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};
