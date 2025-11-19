'use client'

import React, { useEffect, useState } from 'react';
import { useNavigation } from '@/contexts/NavigationContext';
import { usePathname } from 'next/navigation';

interface PageTimeoutHandlerProps {
  timeoutDuration?: number; // in milliseconds, default 4000 (4 seconds)
  showWarning?: boolean; // show warning before refresh
  warningDuration?: number; // warning duration before refresh, default 1000ms
}

const PageTimeoutHandler: React.FC<PageTimeoutHandlerProps> = ({
  timeoutDuration = 4000,
  showWarning = true,
  warningDuration = 1000
}) => {
  const { isLoading, setIsLoading } = useNavigation();
  const pathname = usePathname();
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let warningTimeoutId: NodeJS.Timeout;
    let countdownInterval: NodeJS.Timeout;

    if (isLoading) {
      if (showWarning) {
        // Show warning before the actual timeout
        const warningTime = timeoutDuration - warningDuration;
        
        warningTimeoutId = setTimeout(() => {
          if (isLoading) {
            setShowTimeoutWarning(true);
            setCountdown(Math.ceil(warningDuration / 1000));

            // Start countdown
            countdownInterval = setInterval(() => {
              setCountdown(prev => {
                if (prev <= 1) {
                  clearInterval(countdownInterval);
                  return 0;
                }
                return prev - 1;
              });
            }, 1000);
          }
        }, warningTime);
      }

      // Set the actual timeout for page refresh
      timeoutId = setTimeout(() => {
        if (isLoading) {
          console.warn(`Page loading timeout reached (${timeoutDuration}ms), refreshing page...`);
          console.log(`Current pathname: ${pathname}`);
          
          // Clear loading state first
          setIsLoading(false);
          setShowTimeoutWarning(false);
          
          // Force a hard refresh
          if (typeof window !== 'undefined') {
            // Add a small delay to ensure state updates are processed
            setTimeout(() => {
              window.location.reload();
            }, 100);
          }
        }
      }, timeoutDuration);
    } else {
      // Reset warning state when loading stops
      setShowTimeoutWarning(false);
      setCountdown(0);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (warningTimeoutId) clearTimeout(warningTimeoutId);
      if (countdownInterval) clearInterval(countdownInterval);
    };
  }, [isLoading, timeoutDuration, showWarning, warningDuration, pathname, setIsLoading]);

  // Reset warning when pathname changes
  useEffect(() => {
    setShowTimeoutWarning(false);
    setCountdown(0);
  }, [pathname]);

  // Render timeout warning overlay
  if (showTimeoutWarning && isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center">
        <div className="bg-white rounded-lg p-6 mx-4 max-w-md text-center shadow-xl border">
          <div className="mb-4">
            <div className="w-12 h-12 mx-auto mb-3 bg-orange-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Page Taking Too Long
          </h3>
          
          <p className="text-gray-600 mb-4">
            The page is taking longer than expected to load. Refreshing automatically in:
          </p>
          
          <div className="text-2xl font-bold text-orange-600 mb-4">
            {countdown}s
          </div>
          
          <button
            onClick={() => {
              setIsLoading(false);
              setShowTimeoutWarning(false);
              window.location.reload();
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Refresh Now
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default PageTimeoutHandler; 