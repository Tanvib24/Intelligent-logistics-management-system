import { MapPin, Package, DollarSign, CreditCard, AlertCircle } from 'lucide-react';
import { DriverMapView } from './DriverMapView';
import { DriverActions } from './DriverActions';

interface DeliveryViewProps {
  order: {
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
  };
  onBack: () => void;
  onStartTrip: () => void;
  onCompleteDelivery: () => void;
  onReportIssue: () => void;
  onOpenMenu: () => void;
}

export const DeliveryView = ({
  order,
  onBack,
  onStartTrip,
  onCompleteDelivery,
  onReportIssue,
  onOpenMenu,
}: DeliveryViewProps) => {
  return (
    <div className="min-h-screen bg-[#5D4A3A]">
      {/* Header */}
      <div className="bg-[#5D4A3A] shadow-sm sticky top-0 z-10 border-b border-[#FFD9A8]/30">
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={onBack}
              className="text-[#FF9F1C] font-semibold"
            >
              ← Back to Orders
            </button>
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
          <h1 className="text-xl font-bold text-[#FFF3E6]">Delivery Details</h1>
          <p className="text-sm text-[#FFF3E6]/70">Order #{order.shipmentId.slice(0, 8)}</p>
        </div>
      </div>

      {/* Map - Full Width, Taller */}
      <div className="h-96 w-full">
        <DriverMapView
          origin={{
            latitude: 19.0760,
            longitude: 72.8777,
            label: 'Warehouse / Pickup Point'
          }}
          destination={order.deliveryAddress}
          shipmentId={order.shipmentId}
        />
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Destination Card */}
        <div className="bg-[#FFF3E6] rounded-xl shadow-md p-4">
          <div className="flex items-start gap-3">
            <MapPin className="h-6 w-6 text-[#FF9F1C] flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h2 className="font-bold text-lg text-[#2B1E14] mb-1">{order.destination}</h2>
              <p className="text-[#5D4A3A] text-sm">{order.address}</p>
            </div>
          </div>
        </div>

        {/* Payment Mode - CRITICAL */}
        <div className="bg-[#FFF3E6] rounded-xl shadow-md p-4">
          <h3 className="font-bold text-[#2B1E14] mb-3">Payment Collection</h3>
          {order.paymentMode === 'cod' ? (
            <div className="bg-green-100 border-2 border-green-500 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="h-8 w-8 text-green-600" />
                <div>
                  <p className="font-bold text-[#2B1E14] text-lg">💵 Cash on Delivery</p>
                  <p className="text-[#5D4A3A] text-sm">Collect cash from customer</p>
                </div>
              </div>
              <div className="mt-3 bg-green-200 rounded-lg p-3">
                <p className="text-[#2B1E14] font-semibold text-sm">
                  ⚠️ Remember to collect payment before marking as delivered
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFD9A8] border-2 border-[#FF9F1C] rounded-lg p-4">
              <div className="flex items-center gap-3">
                <CreditCard className="h-8 w-8 text-[#FF9F1C]" />
                <div>
                  <p className="font-bold text-[#2B1E14] text-lg">💳 Online Paid</p>
                  <p className="text-[#5D4A3A] text-sm">No payment collection required</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="bg-[#FFF3E6] rounded-xl shadow-md p-4">
          <h3 className="font-bold text-[#2B1E14] mb-3 flex items-center gap-2">
            <Package className="h-5 w-5" />
            Items to Deliver
          </h3>
          <div className="space-y-2">
            {order.items.map((item, index) => (
              <div key={index} className="flex justify-between items-center py-2 border-b border-[#FFD9A8]/50 last:border-0">
                <span className="text-[#2B1E14]">{item.productName}</span>
                <span className="font-semibold text-[#5D4A3A]">
                  {item.quantity} {item.unit}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Instructions */}
        {order.deliveryInstructions && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#2B1E14] mb-1">Special Instructions</p>
                <p className="text-[#5D4A3A] text-sm">{order.deliveryInstructions}</p>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <DriverActions
          status={order.status}
          paymentMode={order.paymentMode}
          onStartTrip={onStartTrip}
          onCompleteDelivery={onCompleteDelivery}
          onReportIssue={onReportIssue}
        />
      </div>
    </div>
  );
};
