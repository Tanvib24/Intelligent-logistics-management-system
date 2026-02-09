import { useEffect, useState } from 'react';
import { Package, Truck, Users, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { DashboardStats } from '../types';
import api from '../services/api';

export const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      // API returns { success: true, data: {...stats...} }
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Shipments',
      value: stats?.totalShipments || 0,
      icon: Package,
      color: 'bg-blue-500',
      subtext: `${stats?.activeShipments || 0} active`,
    },
    {
      title: 'Delivered Today',
      value: stats?.deliveredToday || 0,
      icon: TrendingUp,
      color: 'bg-green-500',
      subtext: `${stats?.pendingShipments || 0} pending`,
    },
    {
      title: 'Available Vehicles',
      value: stats?.availableVehicles || 0,
      icon: Truck,
      color: 'bg-purple-500',
      subtext: `${stats?.totalVehicles || 0} total`,
    },
    {
      title: 'Available Drivers',
      value: stats?.availableDrivers || 0,
      icon: Users,
      color: 'bg-orange-500',
      subtext: `${stats?.totalDrivers || 0} total`,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
      
      {/* Stats Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">
                      {stat.title}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1 sm:mt-2">
                      {stat.value}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1 truncate">
                      {stat.subtext}
                    </p>
                  </div>
                  <div className={`${stat.color} p-2 sm:p-3 rounded-lg flex-shrink-0 ml-2`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Content Grid - Responsive */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">Recent Activity</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <Package className="h-5 w-5 text-blue-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    New shipment created
                  </p>
                  <p className="text-xs text-gray-500">2 minutes ago</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <Truck className="h-5 w-5 text-green-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    Vehicle assigned to route
                  </p>
                  <p className="text-xs text-gray-500">15 minutes ago</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    Shipment delivered
                  </p>
                  <p className="text-xs text-gray-500">1 hour ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">Quick Actions</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <button className="p-3 sm:p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                <Package className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-gray-900">New Shipment</p>
              </button>
              <button className="p-3 sm:p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors">
                <Truck className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-gray-900">Add Vehicle</p>
              </button>
              <button className="p-3 sm:p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
                <Users className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-gray-900">Add Driver</p>
              </button>
              <button className="p-3 sm:p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-gray-900">View Reports</p>
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
