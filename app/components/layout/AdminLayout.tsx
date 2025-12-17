"use client"

import React, { useRef, useEffect } from 'react';
import { MobileNav } from './MobileNav';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTrialStatus } from '@/hooks/use-trial-status';
import { TrialExpiredScreen } from '@/app/components/TrialExpiredScreen';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/contexts/ThemeContext';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const { isExpired, isOnTrial, daysRemaining, loading } = useTrialStatus();
  const { theme, mode, getThemeVideoPath } = useTheme();
  
  // Hooks must be called before any conditional returns
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Calculate how many days ago the trial expired
  const daysExpired = isExpired && daysRemaining <= 0 ? Math.abs(daysRemaining) : 0;

  // Allow access to profile page even if trial expired
  const isProfilePage = pathname === '/profile';
  const shouldBlockAccess = isExpired && !isProfilePage;

  // Don't show background on spenspoints page (it has its own gradient)
  const isSpensPointsPage = pathname === '/spenspoints';
  // Show video background on mobile for ALL pages (reports, invoicing, orders, etc.) except spenspoints
  const shouldShowBackground = isMobile && !isSpensPointsPage;
  
  const videoPath = getThemeVideoPath(theme);
  const showVideoBackground = shouldShowBackground && videoPath && theme !== 'none';
  const isDarkMode = mode === 'dark';
  
  // Ensure video never pauses and always loops
  useEffect(() => {
    if (!showVideoBackground || !videoRef.current) return;
    
    const video = videoRef.current;
    
    // Force play and prevent pausing
    const handlePause = () => {
      if (video.paused) {
        video.play().catch(() => {
          // Ignore play errors (e.g., if user interaction is required)
        });
      }
    };
    
    const handleEnded = () => {
      video.currentTime = 0;
      video.play().catch(() => {
        // Ignore play errors
      });
    };
    
    // Ensure video is playing
    video.play().catch(() => {
      // Ignore initial play errors
    });
    
    // Add event listeners
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('loadedmetadata', () => {
      video.loop = true;
      video.play().catch(() => {});
    });
    
    // Periodically check and resume if paused
    const checkInterval = setInterval(() => {
      if (video.paused) {
        video.play().catch(() => {});
      }
    }, 1000);
    
    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      clearInterval(checkInterval);
    };
  }, [showVideoBackground, theme]);

  // Show loading state while checking trial status
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Show trial expired screen if trial is expired and not on profile page
  if (shouldBlockAccess) {
    return <TrialExpiredScreen daysExpired={daysExpired} />;
  }
  
  // Determine background class: transparent if video, black if dark mode and no theme, gray otherwise
  const getBackgroundClass = () => {
    if (showVideoBackground) return 'bg-transparent';
    if (isDarkMode && theme === 'none') return 'bg-black';
    return 'bg-gray-50 dark:bg-black';
  };

  return (
    <div className={`min-h-screen relative ${getBackgroundClass()}`}>
      {/* Video Background - Full viewport on mobile */}
      {showVideoBackground && (
        <video
          ref={videoRef}
          key={theme}
          autoPlay
          loop
          muted
          playsInline
          controls={false}
          data-background-theme
          disablePictureInPicture
          disableRemotePlayback
          className="fixed inset-0 w-full h-full object-cover z-0"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            objectFit: 'cover',
            zIndex: 0,
            pointerEvents: 'none',
            transform: isMobile ? 'scale(1.1)' : 'scale(1)',
            transformOrigin: 'center center',
          }}
          onPause={(e) => {
            e.preventDefault();
            const video = e.currentTarget;
            if (video.paused) {
              video.play().catch(() => {});
            }
          }}
          onEnded={(e) => {
            const video = e.currentTarget;
            video.currentTime = 0;
            video.play().catch(() => {});
          }}
        >
          <source src={videoPath} type="video/mp4" />
        </video>
      )}
      
      {/* Fallback background image for mobile when no video theme is selected (only in light mode) */}
      {!showVideoBackground && isMobile && shouldShowBackground && !isDarkMode && (
        <div 
          className="fixed inset-0 bg-cover bg-center bg-no-repeat z-0"
          style={{
            backgroundImage: 'url(https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/theme/Untitled-1.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            backgroundAttachment: 'fixed'
          }}
        />
      )}
      
      {/* Black background fallback when theme is 'none' on mobile in dark mode */}
      {!showVideoBackground && isMobile && shouldShowBackground && theme === 'none' && isDarkMode && (
        <div className="fixed inset-0 bg-black z-0" />
      )}
      
      {/* Gray background fallback when theme is 'none' on mobile in light mode */}
      {!showVideoBackground && isMobile && shouldShowBackground && theme === 'none' && !isDarkMode && (
        <div className="fixed inset-0 bg-gray-50 z-0" />
      )}

      {/* Content Layer */}
      <div className="relative z-10">
        {/* Don't render global MobileNav on dashboard or spenspoints in mobile - they handle their own */}
        {!(isMobile && pathname === '/dashboard') && !(isMobile && isSpensPointsPage) && <MobileNav />}
        
        {/* Main Content - conditional top padding based on mobile/desktop */}
        <main className={`flex-1 overflow-auto pb-20 md:pb-0 ${isMobile ? 'pt-0' : 'pt-20'}`}>
          {children}
        </main>
      </div>
    </div>
  );
};
