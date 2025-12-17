'use client'

import React from 'react';
import Link from 'next/link';
import NavigationLink from '@/app/components/NavigationLink';
import RefreshNavigationLink from '@/app/components/RefreshNavigationLink';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useRoleAccess } from '@/hooks/use-role-access';
import { 
  Home, 
  Package, 
  ShoppingCart, 
  BarChart3,
  Settings,
  TrendingUp,
  DollarSign,
  Users,
  Building2,
  Building
} from 'lucide-react';

const allSidebarItems = [
  { icon: Home, label: 'Home', path: '/', permission: 'canAccessDashboard' },
  { icon: TrendingUp, label: 'Sales', path: '/items', permission: 'canAccessItems' },
  { icon: DollarSign, label: 'Revenue', path: '/reports', permission: 'canAccessReports' },
  { icon: ShoppingCart, label: 'Orders', path: '/orders', permission: 'canAccessOrders' },
  { icon: Package, label: 'Products', path: '/items', permission: 'canAccessItems' },
  { icon: Building2, label: 'Manage Property', path: '/manageproperty', permission: 'canAccessManageProperty' },
  { icon: Building, label: 'My Properties', path: '/my-properties', permission: 'canAccessMyProperties' },
  { icon: Users, label: 'Team', path: '/team', permission: 'canAccessTeam' },
  { icon: BarChart3, label: 'Analytics', path: '/reports', permission: 'canAccessReports' },
  { icon: Settings, label: 'Settings', path: '/settings', permission: 'canAccessSettings' },
];

export const Sidebar: React.FC = () => {
  const { user, profile, brand } = useAuth();
  const permissions = useRoleAccess();
  const pathname = usePathname();

  // Filter sidebar items based on user permissions
  const sidebarItems = allSidebarItems.filter(item => 
    permissions[item.permission as keyof typeof permissions]
  );

  return (
    <div className="w-64 bg-slate-900 text-white flex flex-col min-h-screen">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <h1 className="text-xl font-semibold text-white">{brand?.name || 'CRM'}</h1>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {sidebarItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <li key={item.path}>
                <RefreshNavigationLink
                  href={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </RefreshNavigationLink>
              </li>
            );
          })}
        </ul>
      </nav>
      
      {/* User Section */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center space-x-3 p-3 rounded-lg bg-slate-800">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
            {profile?.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt="Profile" 
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white font-semibold text-sm">
                {brand?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">
              {profile?.full_name || user?.email?.split('@')[0] || 'User'}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {user?.email || 'No email'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
