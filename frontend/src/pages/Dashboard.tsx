import { useEffect, useState } from 'react';
import { Package, Truck, Users, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { DashboardStats } from '../types';
import api from '../services/api';
import { authService } from '../services/auth.service';
import { DriverDashboard } from '../dashboards/driver/DriverDashboard';
import { AdminDashboard } from '../dashboards/admin/AdminDashboard';
import { SuperAdminDashboard } from '../dashboards/super_admin/SuperAdminDashboard';
import { MsmeSellerDashboard } from '../dashboards/msme_seller/MsmeSellerDashboard';
import { MsmeBuyerDashboard } from '../dashboards/msme_buyer/MsmeBuyerDashboard';

export const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const user = authService.getCurrentUser();

  useEffect(() => {
    // Only fetch stats for generic dashboard
    if (user?.role && !['Driver', 'MSME_Seller', 'MSME_Buyer', 'Admin', 'Super_Admin'].includes(user.role)) {
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [user?.role]);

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

  // Route to role-specific dashboards
  if (user?.role === 'Driver') {
    return <DriverDashboard />;
  }

  if (user?.role === 'Admin') {
    return <AdminDashboard />;
  }

  if (user?.role === 'Super_Admin') {
    return <SuperAdminDashboard />;
  }

  if (user?.role === 'MSME_Seller') {
    return <MsmeSellerDashboard />;
  }

  if (user?.role === 'MSME_Buyer') {
    return <MsmeBuyerDashboard />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Shipments',
      value: stats?.totalShipments || 0,
      icon: Package,
      color: 'bg-primary',
      subtext: `${stats?.activeShipments || 0} active`,
    },
    {
      title: 'Delivered Today',
      value: stats?.deliveredToday || 0,
      icon: TrendingUp,
      color: 'bg-green-600',
      subtext: `${stats?.pendingShipments || 0} pending`,
    },
    {
      title: 'Available Vehicles',
      value: stats?.availableVehicles || 0,
      icon: Truck,
      color: 'bg-purple-600',
      subtext: `${stats?.totalVehicles || 0} total`,
    },
    {
      title: 'Available Drivers',
      value: stats?.availableDrivers || 0,
      icon: Users,
      color: 'bg-primary-600',
      subtext: `${stats?.totalDrivers || 0} total`,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-text">Dashboard</h1>
      
      {/* Stats Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="hover:shadow-xl transition-shadow">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-text-muted truncate">
                      {stat.title}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-text mt-1 sm:mt-2">
                      {stat.value}
                    </p>
                    <p className="text-xs sm:text-sm text-text-muted mt-1 truncate">
                      {stat.subtext}
                    </p>
                  </div>
                  <div className={`${stat.color} p-2 sm:p-3 rounded-lg flex-shrink-0 ml-2`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-text-dark" />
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
            <h2 className="text-base sm:text-lg font-semibold text-text">Recent Activity</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-background-lighter rounded-lg">
                <Package className="h-5 w-5 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">
                    New shipment created
                  </p>
                  <p className="text-xs text-text-muted">2 minutes ago</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-background-lighter rounded-lg">
                <Truck className="h-5 w-5 text-green-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">
                    Vehicle assigned to route
                  </p>
                  <p className="text-xs text-text-muted">15 minutes ago</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-background-lighter rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">
                    Shipment delivered
                  </p>
                  <p className="text-xs text-text-muted">1 hour ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <h2 className="text-base sm:text-lg font-semibold text-text">Quick Actions</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <button className="p-3 sm:p-4 bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg transition-colors">
                <Package className="h-5 w-5 sm:h-6 sm:w-6 text-primary mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-text">New Shipment</p>
              </button>
              <button className="p-3 sm:p-4 bg-green-900/20 hover:bg-green-900/30 border border-green-500/30 rounded-lg transition-colors">
                <Truck className="h-5 w-5 sm:h-6 sm:w-6 text-green-500 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-text">Add Vehicle</p>
              </button>
              <button className="p-3 sm:p-4 bg-purple-900/20 hover:bg-purple-900/30 border border-purple-500/30 rounded-lg transition-colors">
                <Users className="h-5 w-5 sm:h-6 sm:w-6 text-purple-500 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-text">Add Driver</p>
              </button>
              <button className="p-3 sm:p-4 bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg transition-colors">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-primary mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-medium text-text">View Reports</p>
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
