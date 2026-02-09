import { useEffect, useState } from 'react';
import { Layout } from '../shared/Layout';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Package, TrendingUp, Clock } from 'lucide-react';
import dashboardApi from '../shared/api';

/**
 * MSME Seller Dashboard
 * Owner: Atharv
 * 
 * Features:
 * - Create and manage shipments
 * - View shipment status
 * - Track deliveries
 * - Manage vehicles and drivers
 */

export const MsmeSellerDashboard = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout role="MSME_Seller">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="MSME_Seller">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Seller Dashboard</h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Shipments</p>
                  <p className="text-3xl font-bold">{stats?.activeShipments || 0}</p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Delivered Today</p>
                  <p className="text-3xl font-bold">{stats?.deliveredToday || 0}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-3xl font-bold">{stats?.pendingShipments || 0}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TODO: Add shipment creation and management */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Recent Shipments</h2>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">Shipment list coming soon...</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
