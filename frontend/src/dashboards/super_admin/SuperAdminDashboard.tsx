import { useEffect, useState } from 'react';
import { Layout } from '../shared/Layout';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Building2, Package, TrendingUp } from 'lucide-react';
import dashboardApi from '../shared/api';

/**
 * Super Admin Dashboard
 * Owner: Maheen
 * 
 * Features:
 * - System-wide overview
 * - Manage all MSMEs
 * - View all shipments across system
 * - System analytics
 */

export const SuperAdminDashboard = () => {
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
      <Layout role="Super_Admin">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout role="Super_Admin">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total MSMEs</p>
                  <p className="text-3xl font-bold">{stats?.totalMsmes || 0}</p>
                </div>
                <Building2 className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">System Shipments</p>
                  <p className="text-3xl font-bold">{stats?.totalShipments || 0}</p>
                </div>
                <Package className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Today</p>
                  <p className="text-3xl font-bold">{stats?.activeShipments || 0}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TODO: Add system-wide analytics */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">System Overview</h2>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">System analytics coming soon...</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};
