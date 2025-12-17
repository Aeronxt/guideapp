'use client'

import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/app/components/ui/button";
import Link from 'next/link';
import NavigationLink from '@/app/components/NavigationLink';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from "@/lib/utils";
import { useIOSDeviceInfo } from "@/hooks/use-ios-device-info";
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import { useTheme } from '@/contexts/ThemeContext';
import { ArrowDown, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

// Bottom navigation items with custom icons
export const bottomNavItems = [
  { 
    name: 'Home', 
    href: '/', 
    iconUrl: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/home.png' 
  },
  { 
    name: 'Reports', 
    href: '/reports', 
    iconUrl: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/graph.png' 
  },
  { 
    name: 'Invoicing', 
    href: '/invoicing', 
    iconUrl: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/receipt.png' 
  },
  { 
    name: 'Orders', 
    href: '/orders', 
    iconUrl: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/package.png' 
  },
  { 
    name: 'Rewards', 
    href: '/spenspoints', 
    iconUrl: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/star.png' 
  },
];

// Export the page URLs for swipe navigation
export const bottomNavPages = bottomNavItems.map(item => item.href);

interface MobileNavProps {
  hide?: boolean;
}

export const MobileNav = ({ hide = false }: MobileNavProps = {}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isIOS, hasLiquidGlassSupport, iosVersion } = useIOSDeviceInfo();
  const { user, loading: authLoading } = useAuth();
  const { hideBottomNav } = useBottomNav();
  const { triggerImpact } = useHapticFeedback();
  const { theme, mode, getThemeVideoPath } = useTheme();
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';
  
  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const pullStartY = useRef(0);
  const pullCurrentY = useRef(0);
  const navRef = useRef<HTMLDivElement>(null);
  const threshold = 80; // Distance to trigger refresh

  // Pull-to-refresh handlers
  useEffect(() => {
    // Calculate if we should hide early for effect dependency
    const isAuthPage = pathname?.startsWith('/auth');
    const isUnauthenticated = !user && !authLoading;
    const shouldHide = authLoading || hide || hideBottomNav || isUnauthenticated || isAuthPage;
    
    if (!navRef.current || shouldHide) return;

    const navElement = navRef.current;
    let startY = 0;
    let currentY = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      // Only allow pull from the nav bar area (bottom 100px)
      const touch = e.touches[0];
      if (touch.clientY < window.innerHeight - 150) return;

      startY = touch.clientY;
      currentY = startY;
      isDragging = true;
      pullStartY.current = startY;
      setIsPulling(true);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;

      e.preventDefault(); // Prevent page scroll while dragging
      
      currentY = e.touches[0].clientY;
      pullCurrentY.current = currentY;
      
      // Calculate pull distance (only positive values - pulling down)
      const distance = Math.max(0, currentY - startY);
      setPullDistance(distance);

      // Trigger haptic feedback when crossing threshold
      if (distance > threshold && distance < threshold + 10) {
        triggerImpact();
      }
    };

    const handleTouchEnd = () => {
      if (!isDragging) return;

      isDragging = false;
      setIsPulling(false);

      if (pullDistance > threshold) {
        handleRefresh();
      } else {
        // Reset if not enough distance
        setPullDistance(0);
      }
    };

    navElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    navElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    navElement.addEventListener('touchend', handleTouchEnd);

    return () => {
      navElement.removeEventListener('touchstart', handleTouchStart);
      navElement.removeEventListener('touchmove', handleTouchMove);
      navElement.removeEventListener('touchend', handleTouchEnd);
    };
  }, [pullDistance, triggerImpact, pathname, user, authLoading, hide, hideBottomNav]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setPullDistance(0);
    
    // Trigger haptic feedback
    await triggerImpact();
    
    // Reload the page
    router.refresh();
    
    // Reset after animation
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  // Calculate pull progress (0 to 1)
  const pullProgress = Math.min(pullDistance / threshold, 1);
  
  // Determine if past quarter threshold
  const pastQuarter = pullDistance > threshold;

  // Get balloon scale for entire navigation item
  const getBalloonScale = (isActive: boolean) => {
    // Balloon effect: active item expands like a balloon (applies to all pages including home)
    if (isActive) {
      return 'scale-105'; // Scale up active item (reduced to prevent overflow)
    }
    return 'scale-95'; // Scale down inactive items
  };

  // Get icon scale for better visibility
  const getIconScale = (isActive: boolean) => {
    if (isActive) {
      return 'scale-110'; // Active icon scales up (reduced to prevent overflow)
    }
    return 'scale-90'; // Inactive icons scale down
  };

  // Determine the styling based on iOS version for floating pill nav
  const getNavBarStyle = () => {
    const isDark = mode === 'dark';
    
    // Transparent Gaussian Blur Glass Style - no backdrop or drop shadows
    // Falls naturally on content with just blur and subtle border
    
    // When theme is active, use even more transparency to show theme through
    if (hasThemeBackground) {
      if (!isIOS) {
        // Web/Android - Transparent gaussian blur with theme
        return isDark 
          ? "bg-gray-900/10 backdrop-blur-3xl border border-white/10"
          : "bg-white/10 backdrop-blur-3xl border border-white/20";
      }
      
      if (hasLiquidGlassSupport && iosVersion !== null && iosVersion >= 18) {
        // iOS 18+ - Ultra transparent liquid glass with theme
        return isDark
          ? "bg-gray-900/5 backdrop-blur-3xl border border-white/5"
          : "bg-white/5 backdrop-blur-3xl border border-white/15";
      } else if (iosVersion !== null && iosVersion >= 15) {
        // iOS 15-17 - Transparent gaussian blur with theme
        return isDark
          ? "bg-gray-900/10 backdrop-blur-3xl border border-white/8"
          : "bg-white/10 backdrop-blur-3xl border border-white/18";
      } else {
        // iOS 14 and below - Transparent blur with theme
        return isDark
          ? "bg-gray-900/15 backdrop-blur-2xl border border-white/10"
          : "bg-white/15 backdrop-blur-2xl border border-white/20";
      }
    }
    
    // Default transparent gaussian blur glass style when no theme
    if (!isIOS) {
      // Web/Android - Transparent gaussian blur glass
      return isDark
        ? "bg-gray-900/15 backdrop-blur-3xl border border-white/10"
        : "bg-white/15 backdrop-blur-3xl border border-white/20";
    }

    if (hasLiquidGlassSupport && iosVersion !== null && iosVersion >= 18) {
      // iOS 18+ - Ultra transparent liquid glass
      return isDark
        ? "bg-gray-900/10 backdrop-blur-3xl border border-white/8"
        : "bg-white/10 backdrop-blur-3xl border border-white/15";
    } else if (iosVersion !== null && iosVersion >= 15) {
      // iOS 15-17 - Transparent gaussian blur glass
      return isDark
        ? "bg-gray-900/15 backdrop-blur-3xl border border-white/10"
        : "bg-white/15 backdrop-blur-3xl border border-white/18";
    } else if (iosVersion !== null && iosVersion >= 13) {
      // iOS 13-14 - Transparent blur glass
      return isDark
        ? "bg-gray-900/20 backdrop-blur-2xl border border-white/12"
        : "bg-white/20 backdrop-blur-2xl border border-white/20";
    } else {
      // iOS 12 and below - Semi-transparent glass
      return isDark
        ? "bg-gray-900/25 backdrop-blur-xl border border-white/15"
        : "bg-white/25 backdrop-blur-xl border border-white/22";
    }
  };

  const getNavContainerStyle = () => {
    if (hasLiquidGlassSupport && iosVersion !== null && iosVersion >= 18) {
      // iOS 18+ - Additional spacing for liquid glass effect
      return "py-2";
    }
    return "py-2";
  };

  const getItemStyle = (isActive: boolean) => {
    const balloonScale = getBalloonScale(isActive);
    const isDark = mode === 'dark';
    const baseStyles = cn(
      "flex flex-col items-center gap-1 py-2 px-1 text-sm",
      "transition-all duration-300 ease-out origin-center",
      balloonScale
    );
    
    if (!isIOS) {
      return cn(
        baseStyles,
        isActive ? "text-primary" : (isDark ? "text-gray-400" : "text-gray-600")
      );
    }

    if (hasLiquidGlassSupport && iosVersion !== null && iosVersion >= 18) {
      // iOS 18+ - Liquid glass with enhanced visual feedback
      return cn(
        baseStyles,
        isActive 
          ? "text-primary font-medium" 
          : (isDark ? "text-gray-400" : "text-gray-600")
      );
    } else if (iosVersion !== null && iosVersion >= 15) {
      // iOS 15-17 - Modern iOS styling
      return cn(
        baseStyles,
        isActive 
          ? "text-primary font-semibold" 
          : (isDark ? "text-gray-400" : "text-gray-600")
      );
    } else {
      // iOS 14 and below - Traditional styling
      return cn(
        baseStyles,
        isActive 
          ? "text-primary font-medium" 
          : (isDark ? "text-gray-400" : "text-gray-600")
      );
    }
  };

  // Hide nav bar during auth loading, when explicitly hidden, when hideBottomNav is true,
  // when user is not authenticated, when on any auth page (before user signs in), 
  // or when on create order page
  const isAuthPage = pathname?.startsWith('/auth');
  const isCreateOrderPage = pathname === '/orders/create';
  const isUnauthenticated = !user && !authLoading; // User is not logged in and not loading
  const shouldHide = authLoading || hide || hideBottomNav || isUnauthenticated || isAuthPage || isCreateOrderPage;

  // Don't render the nav bar at all if it should be hidden
  if (shouldHide) {
    return null;
  }

  return (
    <>
      {/* Pull-to-Refresh Indicator */}
      <AnimatePresence>
        {(isPulling || isRefreshing) && pullDistance > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-[60] pointer-events-none"
            style={{
              transform: `translate(-50%, ${pullDistance * 0.5}px) rotate(${pullProgress * 180}deg)`
            }}
          >
            <div className="flex flex-col items-center gap-2">
              <motion.div
                animate={{
                  scale: pastQuarter ? 1.2 : 1,
                  color: pastQuarter ? '#3b82f6' : '#9ca3af'
                }}
                transition={{ duration: 0.2 }}
              >
                {isRefreshing ? (
                  <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                ) : (
                  <ArrowDown className="w-8 h-8" />
                )}
              </motion.div>
              <motion.div
                className="w-24 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden"
                style={{ opacity: pullProgress }}
              >
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${pullProgress * 100}%` }}
                  transition={{ duration: 0.1 }}
                />
              </motion.div>
              {isRefreshing && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-gray-600 dark:text-gray-400 font-medium"
                >
                  Refreshing...
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation Bar - Floating Pill Shape */}
      <div 
        ref={navRef}
        className={cn(
          "fixed-bottom-nav md:hidden",
          hideBottomNav && "pointer-events-none"
        )}
        data-hidden={hideBottomNav ? "true" : "false"}
        style={hideBottomNav ? { zIndex: 0, pointerEvents: 'none' } : { zIndex: 40 }}
      >
        <div 
          className="px-8 pb-6 pt-2"
          style={isPulling ? {
            transform: `translateY(${pullDistance * 0.1}px)`
          } : undefined}
        >
          <div className={cn(
            "rounded-full",
            "max-w-full mx-auto",
            getNavBarStyle()
          )} style={{ 
            marginBottom: 'env(safe-area-inset-bottom)',
            paddingLeft: 'env(safe-area-inset-left)',
            paddingRight: 'env(safe-area-inset-right)'
          }}>
            <nav className={cn("flex justify-evenly items-center", getNavContainerStyle())}>
            {bottomNavItems.map((item) => {
              // Make Home active when on either / or /dashboard
              const isActive = item.href === '/' 
                ? (pathname === '/' || pathname === '/dashboard')
                : pathname === item.href;
              
              return (
                <NavigationLink
                  key={item.name}
                  href={item.href}
                  className={getItemStyle(isActive)}
                >
                  <div className={cn(
                    "w-6 h-6 transition-all duration-300 ease-out",
                    getIconScale(isActive)
                  )}>
                    <Image
                      src={item.iconUrl}
                      alt={item.name}
                      width={24}
                      height={24}
                      className="w-full h-full object-contain dark:brightness-0 dark:invert"
                      unoptimized
                    />
                  </div>
                  <span className={cn(
                    "text-xs font-medium transition-opacity duration-300",
                    isActive ? "opacity-100" : "opacity-70"
                  )}>
                    {item.name}
                  </span>
                </NavigationLink>
              );
            })}
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}; 