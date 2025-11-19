"use client"

import React from 'react';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTrialStatus } from '@/hooks/use-trial-status';
import { TrialExpiredScreen } from '@/app/components/TrialExpiredScreen';
import { usePathname } from 'next/navigation';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const { isExpired, isOnTrial, daysRemaining, loading } = useTrialStatus();

  // Calculate how many days ago the trial expired
  const daysExpired = isExpired && daysRemaining <= 0 ? Math.abs(daysRemaining) : 0;

  // Allow access to profile page even if trial expired
  const isProfilePage = pathname === '/profile';
  const shouldBlockAccess = isExpired && !isProfilePage;

  // Show loading state while checking trial status
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show trial expired screen if trial is expired and not on profile page
  if (shouldBlockAccess) {
    return <TrialExpiredScreen daysExpired={daysExpired} />;
  }

  // Don't show background image on dashboard page
  const isDashboardPage = pathname === '/dashboard';
  const isSpensPointsPage = pathname === '/spenspoints';

  return (
    <div 
      className="min-h-screen bg-gray-50"
      style={{
        backgroundImage: isMobile && !isDashboardPage && !isSpensPointsPage
          ? 'url(https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/theme/Untitled-1.png)' 
          : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      <Header />
      {/* Don't render global MobileNav on dashboard or spenspoints in mobile - they handle their own */}
      {!(isMobile && isDashboardPage) && !(isMobile && isSpensPointsPage) && <MobileNav />}
      
      {/* Main Content - conditional top padding based on mobile/desktop */}
      <main className={`flex-1 overflow-auto pb-20 md:pb-0 ${isMobile ? 'pt-0' : 'pt-20'}`}>
        {children}
      </main>
    </div>
  );
};
