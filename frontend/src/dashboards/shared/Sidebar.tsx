import { Link, useLocation } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface MenuItem {
  path: string;
  icon: LucideIcon;
  label: string;
  roles: string[];
}

interface SidebarProps {
  role: string;
}

export const Sidebar = ({ role }: SidebarProps) => {
  const location = useLocation();

  // Menu items will be imported from role-specific configs
  const menuItems: MenuItem[] = [];

  return (
    <aside className="hidden lg:block w-64 bg-gray-900 min-h-screen">
      <nav className="mt-8 px-4">
        <ul className="space-y-2">
          {menuItems
            .filter(item => item.roles.includes(role))
            .map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={clsx(
                      'flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors',
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    )}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              );
            })}
        </ul>
      </nav>
    </aside>
  );
};
