'use client'

import React, { useState, useEffect } from 'react';
import { Bell, ChevronDown, User, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';
import NavigationLink from '@/app/components/NavigationLink';
import { ChatIcon } from '@/app/components/ChatIcon';
import { NotificationsDrawer } from '@/app/components/layout/NotificationsDrawer';
import { usePathname, useRouter } from 'next/navigation';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useNavigationWithLoader } from '@/hooks/use-navigation';
import { useRoleAccess } from '@/hooks/use-role-access';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';

const allNavigationItems = [
  { label: 'Overview', path: '/', permission: 'canAccessDashboard' },
  { label: 'Performance', path: '/reports', permission: 'canAccessReports' },
  { label: 'Manage Property', path: '/manageproperty', permission: 'canAccessManageProperty' },
  { label: 'My Properties', path: '/my-properties', permission: 'canAccessMyProperties' },
  { label: 'Orders', path: '/orders', permission: 'canAccessOrders' },
  { label: 'Customers', path: '/customers', permission: 'canAccessCustomers' },
  { label: 'Product', path: '/items', permission: 'canAccessItems' },
  { label: 'Teams', path: '/team', permission: 'canAccessTeam' },
  { label: 'Invoicing', path: '/invoicing', permission: 'canAccessInvoicing' },
  { label: 'SpensPoints', path: '/spenspoints', permission: 'canAccessSettings' },
  { label: 'Tools', path: '/settings', permission: 'canAccessSettings' },
];

export const Header: React.FC = () => {
  const { user, profile, brand, signOut, loading } = useAuth();
  const permissions = useRoleAccess();
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const router = useRouter();
  const { push } = useNavigationWithLoader();
  const [isScrolled, setIsScrolled] = useState(false);

  // Filter navigation items based on user permissions
  const navigationItems = allNavigationItems.filter(item => 
    permissions[item.permission as keyof typeof permissions]
  );
  
  // Show loading state if user exists but profile hasn't loaded yet
  const isLoadingNav = user && !profile;
  
  // Debug logging for navigation issues
  useEffect(() => {
    if (user && profile) {
      console.log('🧭 Header navigation:', {
        hasUser: !!user,
        hasProfile: !!profile,
        hasBrandId: !!profile?.brand_id,
        hasBrand: !!brand,
        permissions,
        navigationItemsCount: navigationItems.length,
        isLoadingNav
      });
    }
  }, [user, profile, brand, permissions, navigationItems.length, isLoadingNav]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Hide entire header on mobile
  if (isMobile) {
    return null;
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out px-6 bg-black/60 backdrop-blur-sm">
      <div className={cn(
        "flex justify-between items-center transition-all duration-300 ease-in-out",
        isScrolled 
          ? "py-2 justify-center" 
          : "py-2"
      )}>
        <img src="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/public//spensitlogo.png" alt="Spensit Dashboard Logo" className={cn(
          "w-35 h-12 transition-all duration-300 ease-in-out brightness-0 invert",
          isScrolled ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
        )} />
        
        {/* Navigation - Pill background only when scrolled */}
        <nav className={cn(
          "hidden md:flex items-center space-x-1 transition-all duration-300 ease-in-out",
          isScrolled 
            ? "bg-black/80 backdrop-blur-md shadow-lg rounded-full px-4 py-2 border border-gray-700/50" 
            : ""
        )}>
          {isLoadingNav ? (
            // Loading skeleton - show placeholder nav items
            <>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={`skeleton-${i}`}
                  className="px-6 py-2.5 rounded-full bg-white/10 animate-pulse"
                  style={{ width: `${60 + i * 10}px` }}
                >
                  <div className="h-4 bg-white/20 rounded"></div>
                </div>
              ))}
            </>
          ) : navigationItems.length === 0 ? (
            // No permissions - show message or default items
            <div className="px-6 py-2.5 text-sm text-gray-300">
              Loading navigation...
            </div>
          ) : (
            // Show actual navigation items
            navigationItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <NavigationLink
                  key={item.path}
                  href={item.path}
                  className={cn(
                    "px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-white/20 text-white shadow-lg"
                      : "text-gray-300 hover:text-white hover:bg-white/10"
                  )}
                >
                  {item.label}
                </NavigationLink>
              );
            })
          )}
        </nav>
        
        {/* Right side actions - Hidden when scrolled */}
        <div className={cn(
          "flex items-center gap-4 transition-all duration-300 ease-in-out",
          isScrolled ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
        )}>
          {/* SpensAI Chatbot */}
          <ChatIcon size="sm" />
          
          {/* Search icon */}
          <button className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
          
          {/* Notifications */}
          <NotificationsDrawer />
          
          {/* User profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 pl-3 border-l border-gray-700 hover:bg-white/10 rounded-lg p-2 transition-colors">
                <div className="text-right hidden sm:block">
                  <div className="text-sm font-medium text-white">
                    {brand?.name || 'Your Brand'}
                  </div>
                  <div className="text-xs text-gray-300">
                    {user?.email || 'No email'}
                  </div>
                </div>
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center overflow-hidden">
                  {profile?.avatar_url ? (
                    <img 
                      src={profile.avatar_url} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-semibold text-sm">
                      {brand?.name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-gray-300" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-3 py-2">
                <div className="text-sm font-medium text-gray-900">
                  {profile?.full_name || 'User'}
                </div>
                <div className="text-xs text-gray-500">
                  {user?.email}
                </div>
                <div className="text-xs text-blue-600 mt-1">
                  Brand: {brand?.name || 'No brand'}
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => push('/profile')}>
                <User className="w-4 h-4 mr-2" />
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => push('/settings')}>
                <Settings className="w-4 h-4 mr-2" />
                Account Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={async () => {
                  await signOut();
                  push('/auth/signin');
                }}
                className="text-red-600 focus:text-red-600"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
