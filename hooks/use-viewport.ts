import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

interface ViewportInfo {
  width: number;
  height: number;
  deviceType: DeviceType;
  isTablet: boolean;
  isMobile: boolean;
  isDesktop: boolean;
  isNative: boolean;
  platform: 'ios' | 'android' | 'web';
}

/**
 * Hook to detect viewport size and device type
 * Treats tablets as mobile for UI purposes
 */
export function useViewport(): ViewportInfo {
  const [viewport, setViewport] = useState<ViewportInfo>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    const height = typeof window !== 'undefined' ? window.innerHeight : 0;
    const isNative = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';
    
    // Determine device type
    let deviceType: DeviceType = 'mobile';
    if (width >= 1024) {
      deviceType = 'desktop';
    } else if (width >= 768) {
      deviceType = 'tablet';
    }

    return {
      width,
      height,
      deviceType,
      isTablet: deviceType === 'tablet',
      isMobile: deviceType === 'mobile',
      isDesktop: deviceType === 'desktop',
      isNative,
      platform,
    };
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isNative = Capacitor.isNativePlatform();
      const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';

      let deviceType: DeviceType = 'mobile';
      if (width >= 1024) {
        deviceType = 'desktop';
      } else if (width >= 768) {
        deviceType = 'tablet';
      }

      setViewport({
        width,
        height,
        deviceType,
        isTablet: deviceType === 'tablet',
        isMobile: deviceType === 'mobile',
        isDesktop: deviceType === 'desktop',
        isNative,
        platform,
      });
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Call once to set initial state

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return viewport;
}

/**
 * Utility function to check if device should use mobile UI
 * Returns true for both mobile and tablet devices
 */
export function shouldUseMobileUI(): boolean {
  if (typeof window === 'undefined') return true;
  
  const width = window.innerWidth;
  // Treat tablets (768-1024px) as mobile for UI purposes
  return width < 1024;
}

/**
 * Get CSS class for viewport-specific styling
 */
export function getViewportClass(): string {
  if (typeof window === 'undefined') return 'viewport-mobile';
  
  const width = window.innerWidth;
  if (width >= 1024) return 'viewport-desktop';
  if (width >= 768) return 'viewport-tablet';
  return 'viewport-mobile';
}
