import { useEffect, useState } from 'react';
import { Layout } from '../shared/Layout';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Package, Truck, Users, Warehouse } from 'lucide-react';
import dashboardApi from '../shared/api';

/**
 * Admin Dashboard
 * Owner: Maheen
 * 
 * Features:
 * - Full MSME management
 * - Create/edit shipments, vehicles, drivers, warehouses
 * - View analytics for their MSME
 */

export const AdminDashboard = () => {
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
      <Layout role="Admin">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="Admin">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Shipments</p>
                  <p className="text-3xl font-bold">{stats?.totalShipments || 0}</p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Vehicles</p>
                  <p className="text-3xl font-bold">{stats?.totalVehicles || 0}</p>
                </div>
                <Truck className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Drivers</p>
                  <p className="text-3xl font-bold">{stats?.totalDrivers || 0}</p>
                </div>
                <Users className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Warehouses</p>
                  <p className="text-3xl font-bold">{stats?.totalWarehouses || 0}</p>
                </div>
                <Warehouse className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TODO: Add more admin-specific features */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Recent Activity</h2>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">Activity feed coming soon...</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
