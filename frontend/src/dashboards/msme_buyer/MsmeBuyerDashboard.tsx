import { useEffect, useState } from 'react';
import { Layout } from '../shared/Layout';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Package, MapPin, Clock } from 'lucide-react';
import { MapView } from '../shared/MapView';
import dashboardApi from '../shared/api';

/**
 * MSME Buyer Dashboard
 * Owner: Tanvi
 * 
 * Features:
 * - Track incoming shipments
 * - View delivery status
 * - Real-time tracking on map (read-only)
 * - Delivery notifications
 */

export const MsmeBuyerDashboard = () => {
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
      <Layout role="MSME_Buyer">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="MSME_Buyer">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Buyer Dashboard</h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Incoming Shipments</p>
                  <p className="text-3xl font-bold">{stats?.incomingShipments || 0}</p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">In Transit</p>
                  <p className="text-3xl font-bold">{stats?.inTransit || 0}</p>
                </div>
                <MapPin className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Expected Today</p>
                  <p className="text-3xl font-bold">{stats?.expectedToday || 0}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Read-only map view */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Live Tracking</h2>
          </CardHeader>
          <CardContent>
            <MapView readonly={true} />
          </CardContent>
        </Card>

        {/* TODO: Add shipment tracking list */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Incoming Orders</h2>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">Order tracking coming soon...</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
