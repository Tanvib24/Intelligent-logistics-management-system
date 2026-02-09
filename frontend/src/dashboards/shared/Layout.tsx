import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface LayoutProps {
  children: ReactNode;
  role: string;
}

export const Layout = ({ children, role }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Topbar role={role} />
      <div className="flex">
        <Sidebar role={role} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
