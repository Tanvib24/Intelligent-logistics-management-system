import { useEffect, useState } from 'react';
import { X, Bell, AlertTriangle, Navigation, TrendingUp, Clock, MapPin, Package, CheckCircle } from 'lucide-react';

interface Notification {
  id: string;
  type: 'congestion_alert' | 'new_route' | 'delay_detected' | 'eta_updated' | 'new_order' | 'route_updated' | 'delivery_acknowledged';
  title: string;
  message: string;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
  read: boolean;
  shipmentId?: string;
}

export const DriverNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showPanel, setShowPanel] = useState(false);
  const [toastNotification, setToastNotification] = useState<Notification | null>(null);

  useEffect(() => {
    // TODO: Connect to WebSocket for real-time agent notifications
    // For now, simulate notifications with mock data
    const mockNotifications: Notification[] = [
      {
        id: '1',
        type: 'congestion_alert',
        title: 'Traffic Congestion Ahead',
        message: 'Heavy traffic detected on MG Road. Estimated delay: 15 minutes',
        timestamp: new Date(Date.now() - 5 * 60000),
        priority: 'high',
        read: false,
        shipmentId: 'SHP-001-ABC',
      },
      {
        id: '2',
        type: 'new_route',
        title: 'Alternative Route Available',
        message: 'Faster route found via Park Street. Save 10 minutes',
        timestamp: new Date(Date.now() - 10 * 60000),
        priority: 'medium',
        read: false,
        shipmentId: 'SHP-001-ABC',
      },
      {
        id: '3',
        type: 'delay_detected',
        title: 'Delay Detected',
        message: 'You are running 20 minutes behind schedule',
        timestamp: new Date(Date.now() - 15 * 60000),
        priority: 'high',
        read: true,
        shipmentId: 'SHP-001-ABC',
      },
    ];
    
    setNotifications(mockNotifications);

    // Simulate receiving a new notification after 3 seconds
    const timer = setTimeout(() => {
      const newNotification: Notification = {
        id: '4',
        type: 'eta_updated',
        title: 'ETA Updated',
        message: 'New estimated arrival: 2:45 PM (15 min delay)',
        timestamp: new Date(),
        priority: 'medium',
        read: false,
        shipmentId: 'SHP-001-ABC',
      };
      
      setNotifications(prev => [newNotification, ...prev]);
      setToastNotification(newNotification);
      
      // Auto-hide toast after 5 seconds
      setTimeout(() => setToastNotification(null), 5000);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'congestion_alert':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'new_route':
        return <Navigation className="h-5 w-5 text-blue-500" />;
      case 'delay_detected':
        return <Clock className="h-5 w-5 text-orange-500" />;
      case 'eta_updated':
        return <TrendingUp className="h-5 w-5 text-purple-500" />;
      case 'new_order':
        return <Package className="h-5 w-5 text-green-500" />;
      case 'route_updated':
        return <MapPin className="h-5 w-5 text-yellow-500" />;
      case 'delivery_acknowledged':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: Notification['priority']) => {
    switch (priority) {
      case 'high':
        return 'border-l-red-500 bg-red-50';
      case 'medium':
        return 'border-l-orange-500 bg-orange-50';
      case 'low':
        return 'border-l-blue-500 bg-blue-50';
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Toast Notification - Enterprise Positioning (Top Center) */}
      {toastNotification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-[60] animate-slide-down">
          <div className={`bg-white rounded-xl shadow-2xl border-l-4 ${getPriorityColor(toastNotification.priority)} p-4 backdrop-blur-sm`}>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {getIcon(toastNotification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#2B1E14] text-sm">{toastNotification.title}</p>
                <p className="text-xs text-[#5D4A3A] mt-1 line-clamp-2">{toastNotification.message}</p>
              </div>
              <button
                onClick={() => setToastNotification(null)}
                className="flex-shrink-0 text-[#5D4A3A]/60 hover:text-[#2B1E14] transition-colors p-1 rounded hover:bg-gray-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Bell Icon - Enterprise Header Integration (Inline with Header) */}
      <div className="fixed top-6 right-20 z-[55]">
        <button
          onClick={() => setShowPanel(!showPanel)}
          className="relative bg-white text-[#5D4A3A] p-2.5 rounded-full shadow-lg hover:shadow-xl hover:bg-gray-50 transition-all border border-gray-200 hover:scale-105"
          aria-label="Open notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center shadow-md animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Notification Panel - Enterprise Design */}
      {showPanel && (
        <>
          {/* Overlay with blur effect */}
          <div
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[56] animate-fadeIn"
            onClick={() => setShowPanel(false)}
          />

          {/* Panel - Professional Slide-in */}
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-[57] transform transition-transform duration-300 ease-out overflow-hidden flex flex-col">
            {/* Header - Clean Professional Design */}
            <div className="bg-gradient-to-r from-[#5D4A3A] to-[#6B5647] p-5 flex items-center justify-between border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-white">Notifications</h2>
                <p className="text-white/80 text-xs mt-0.5">
                  {unreadCount === 0 ? 'All caught up' : `${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`}
                </p>
              </div>
              <button
                onClick={() => setShowPanel(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-lg transition-all"
                aria-label="Close notifications"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mark all as read button - Subtle */}
            {unreadCount > 0 && (
              <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-[#5D4A3A] hover:text-[#2B1E14] font-medium hover:underline transition-colors"
                >
                  Mark all as read
                </button>
              </div>
            )}

            {/* Notifications List - Clean Scrollable Area */}
            <div className="flex-1 overflow-y-auto bg-gray-50">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-8">
                  <div className="bg-white rounded-full p-6 mb-4 shadow-sm">
                    <Bell className="h-12 w-12 text-gray-300" />
                  </div>
                  <p className="text-[#2B1E14] font-medium text-sm">No notifications</p>
                  <p className="text-[#5D4A3A]/70 text-xs mt-2 max-w-xs">
                    You're all caught up! New alerts will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-white transition-colors cursor-pointer ${
                        !notification.read ? 'bg-blue-50/30' : 'bg-white'
                      }`}
                      onClick={() => markAsRead(notification.id)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {getIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className={`text-sm text-[#2B1E14] ${!notification.read ? 'font-semibold' : 'font-medium'}`}>
                              {notification.title}
                            </p>
                            {!notification.read && (
                              <span className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-1.5"></span>
                            )}
                          </div>
                          <p className="text-xs text-[#5D4A3A] leading-relaxed line-clamp-2">
                            {notification.message}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-[#5D4A3A]/60">
                              {formatTime(notification.timestamp)}
                            </p>
                            {notification.shipmentId && (
                              <span className="text-xs text-[#5D4A3A] font-mono bg-gray-100 px-2 py-0.5 rounded">
                                {notification.shipmentId}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            clearNotification(notification.id);
                          }}
                          className="flex-shrink-0 text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100 transition-colors"
                          aria-label="Delete notification"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};
