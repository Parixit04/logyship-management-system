import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Truck,
  LayoutDashboard,
  Package,
  Calendar,
  BarChart3,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Building,
  Building2,
  Map as MapIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const getNavItems = (userRole?: string): NavItem[] => {
  // Default items for all users
  const baseItems: NavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  // Role-specific items
  if (userRole === 'customer') {
    return [
      ...baseItems.slice(0, 1),
      { label: 'Book Shipment', href: '/shipments', icon: Package, roles: ['customer'] },
      { label: 'My Bookings', href: '/shipments', icon: Package, roles: ['customer'] },
      baseItems[1],
    ];
  }

  if (userRole === 'driver') {
    return [
      ...baseItems.slice(0, 1),
      { label: 'My Trucks', href: '/driver', icon: Truck, roles: ['driver'] },
      { label: 'Available Shipments', href: '/driver', icon: Package, roles: ['driver'] },
      baseItems[1],
    ];
  }

  // Admin and Manager items
  return [
    ...baseItems.slice(0, 1),
    { label: 'Shipments', href: '/shipments', icon: Package, roles: ['admin', 'manager'] },
    { label: 'Tracking Map', href: '/admin/tracking', icon: MapIcon, roles: ['admin', 'manager'] },
    { label: 'Docks & Schedule', href: '/docks', icon: Calendar, roles: ['admin', 'manager'] },
    { label: 'Trucks', href: '/trucks', icon: Truck, roles: ['admin', 'manager'] },
    { label: 'Warehouses', href: '/warehouses', icon: Building2, roles: ['admin', 'manager'] },
    { label: 'Partner Approvals', href: '/admin/partners', icon: Building, roles: ['admin', 'manager'] },
    { label: 'Inquiries', href: '/admin/inquiries', icon: ClipboardList, roles: ['admin', 'manager'] },
    { label: 'Analytics', href: '/analytics', icon: BarChart3, roles: ['admin', 'manager'] },
    { label: 'Users', href: '/users', icon: Users, roles: ['admin'] },
    baseItems[1],
  ];
};

export default function Sidebar() {
  const location = useLocation();
  const { user, logout, hasRole } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const navItems = getNavItems(user?.role);

  const filteredNavItems = navItems.filter(
    (item) => !item.roles || hasRole(item.roles)
  );

  return (
    <aside
      className={`${collapsed ? 'w-20' : 'w-64'
        } bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] flex flex-col transition-all duration-300`}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[hsl(var(--sidebar-border))]">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
            <Truck className="w-6 h-6" />
          </div>
          {!collapsed && <span className="text-xl font-bold">LogyShip</span>}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-lg hover:bg-white/10 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.label}
              to={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${isActive
                ? 'bg-[hsl(var(--sidebar-primary))] text-[hsl(var(--sidebar-primary-foreground))]'
                : 'hover:bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-foreground))]/80'
                }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : ''}`} />
              {!collapsed && <span className="font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-[hsl(var(--sidebar-border))]">
        {!collapsed && (
          <div className="mb-4 px-3">
            <p className="text-sm font-medium">{user?.full_name}</p>
            <p className="text-xs text-white/60 capitalize">{user?.role}</p>
          </div>
        )}
        <Button
          variant="ghost"
          className={`w-full justify-start text-white/80 hover:text-white hover:bg-white/10 ${collapsed ? 'px-3' : ''
            }`}
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="ml-3">Logout</span>}
        </Button>
      </div>
    </aside>
  );
}
