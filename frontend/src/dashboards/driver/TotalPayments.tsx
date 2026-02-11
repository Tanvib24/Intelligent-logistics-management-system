import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, Calendar, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';

interface PaymentSummary {
  totalEarnings: number;
  codCollected: number;
  onlinePayments: number;
  deliveriesCount: number;
  thisMonth: number;
  lastMonth: number;
}

interface PaymentDetail {
  id: string;
  shipmentId: string;
  destination: string;
  amount: number;
  paymentMode: 'cod' | 'online';
  date: string;
}

interface TotalPaymentsProps {
  onOpenMenu: () => void;
}

export const TotalPayments = ({ onOpenMenu }: TotalPaymentsProps) => {
  const [summary, setSummary] = useState<PaymentSummary>({
    totalEarnings: 0,
    codCollected: 0,
    onlinePayments: 0,
    deliveriesCount: 0,
    thisMonth: 0,
    lastMonth: 0,
  });
  const [payments, setPayments] = useState<PaymentDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPaymentData();
  }, []);

  const loadPaymentData = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      // const response = await api.get('/payments/driver/summary');
      
      // Mock data
      const mockPayments: PaymentDetail[] = [
        {
          id: '1',
          shipmentId: 'SHP-001-ABC',
          destination: 'Agarwal Traders',
          amount: 5000,
          paymentMode: 'cod',
          date: '2024-02-10T14:30:00Z',
        },
        {
          id: '2',
          shipmentId: 'SHP-002-DEF',
          destination: 'Kumar Enterprises',
          amount: 3500,
          paymentMode: 'online',
          date: '2024-02-09T11:15:00Z',
        },
        {
          id: '3',
          shipmentId: 'SHP-003-GHI',
          destination: 'Sharma Wholesale',
          amount: 4200,
          paymentMode: 'cod',
          date: '2024-02-08T16:45:00Z',
        },
      ];

      const totalEarnings = mockPayments.reduce((sum, p) => sum + p.amount, 0);
      const codCollected = mockPayments
        .filter(p => p.paymentMode === 'cod')
        .reduce((sum, p) => sum + p.amount, 0);
      const onlinePayments = mockPayments
        .filter(p => p.paymentMode === 'online')
        .reduce((sum, p) => sum + p.amount, 0);

      setSummary({
        totalEarnings,
        codCollected,
        onlinePayments,
        deliveriesCount: mockPayments.length,
        thisMonth: totalEarnings,
        lastMonth: 8500,
      });
      setPayments(mockPayments);
    } catch (error) {
      console.error('Failed to load payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-text-muted">Loading payments...</p>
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
              <DollarSign className="h-7 w-7 text-[#FFF3E6]" />
              <div>
                <h1 className="text-2xl font-bold text-[#FFF3E6]">Total Payments</h1>
                <p className="text-[#FFF3E6]/70 text-sm">Your earnings summary</p>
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

      {/* Summary Cards */}
      <div className="p-4 -mt-8">
        {/* Total Earnings Card */}
        <div className="mb-6 bg-green-600 rounded-2xl shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">Total Earnings</p>
              <p className="text-4xl font-bold text-white mt-1">
                {formatCurrency(summary.totalEarnings)}
              </p>
              <p className="text-white/70 text-xs mt-2">
                From {summary.deliveriesCount} deliveries
              </p>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
              <Wallet className="h-10 w-10 text-white" />
            </div>
          </div>
        </div>

        {/* Payment Breakdown */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* COD Collected */}
          <div className="bg-yellow-500 rounded-2xl shadow-xl p-4">
            <div className="text-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-white">
                {formatCurrency(summary.codCollected)}
              </p>
              <p className="text-xs text-white/80 font-medium mt-1">COD Collected</p>
            </div>
          </div>

          {/* Online Payments */}
          <div className="bg-blue-500 rounded-2xl shadow-xl p-4">
            <div className="text-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-2">
                <Wallet className="h-6 w-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-white">
                {formatCurrency(summary.onlinePayments)}
              </p>
              <p className="text-xs text-white/80 font-medium mt-1">Online Paid</p>
            </div>
          </div>
        </div>

        {/* Monthly Comparison */}
        <div className="bg-[#FFF3E6] rounded-2xl shadow-lg p-5 mb-6">
          <h3 className="font-bold text-[#2B1E14] flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-[#FF9F1C]" />
            Monthly Comparison
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[#5D4A3A] text-sm">This Month</span>
              <span className="text-[#2B1E14] font-bold">{formatCurrency(summary.thisMonth)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5D4A3A] text-sm">Last Month</span>
              <span className="text-[#5D4A3A]">{formatCurrency(summary.lastMonth)}</span>
            </div>
            <div className="pt-2 border-t border-[#FFD9A8]">
              <div className="flex items-center justify-between">
                <span className="text-[#5D4A3A] text-sm">Growth</span>
                <span className={`font-bold ${
                  summary.thisMonth > summary.lastMonth ? 'text-green-600' : 'text-red-600'
                }`}>
                  {summary.thisMonth > summary.lastMonth ? '+' : ''}
                  {formatCurrency(summary.thisMonth - summary.lastMonth)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Payments */}
        <div>
          <h3 className="font-bold text-[#FFF3E6] mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#FF9F1C]" />
            Recent Payments
          </h3>
          <div className="space-y-3">
            {payments.map((payment) => (
              <div key={payment.id} className="bg-[#FFF3E6] rounded-2xl shadow-lg p-4 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-[#2B1E14]">{payment.destination}</p>
                    <p className="text-xs text-[#5D4A3A] font-mono">{payment.shipmentId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-[#FF9F1C]">
                      {formatCurrency(payment.amount)}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      payment.paymentMode === 'cod'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {payment.paymentMode === 'cod' ? 'COD' : 'Online'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#5D4A3A]">{formatDate(payment.date)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
